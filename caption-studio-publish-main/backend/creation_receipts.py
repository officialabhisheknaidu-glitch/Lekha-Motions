"""Durable replay receipts for record-creating API requests."""

from datetime import datetime, timedelta, timezone
import hashlib
import json
import re

from fastapi import HTTPException
from google.api_core.exceptions import FailedPrecondition
from google.cloud import firestore
from google.cloud.firestore_v1.base_query import FieldFilter


_COLLECTION = "creation_receipts"
_RETENTION = timedelta(days=7)


def _digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def creation_receipt(db, uid, operation, headers, inputs):
    key = (headers.get("x-idempotency-key") or headers.get("idempotency-key") or "").strip()
    if not key:
        return None
    if len(key) > 128 or not re.fullmatch(r"[A-Za-z0-9._:-]+", key):
        raise HTTPException(400, "Invalid idempotency key")
    ref = db.collection(_COLLECTION).document(_digest([uid, operation, key]))
    return ref, _digest(inputs)


def replay_created_resource(receipt, transaction=None):
    if receipt is None:
        return None
    ref, fingerprint = receipt
    snapshot = ref.get(transaction=transaction)
    if not snapshot.exists:
        return None
    stored = snapshot.to_dict() or {}
    expires_at = stored.get("expire_at")
    if not isinstance(expires_at, datetime):
        raise HTTPException(503, "The original request could not be recovered")
    if expires_at <= datetime.now(timezone.utc):
        return None
    if stored.get("fingerprint") != fingerprint:
        raise HTTPException(409, "This idempotency key was used with different data")
    resource_id = stored.get("resource_id")
    if not resource_id:
        raise HTTPException(503, "The original request could not be recovered")
    return resource_id


def store_created_resource(transaction, receipt, resource_id):
    if receipt is not None:
        ref, fingerprint = receipt
        transaction.set(ref, {
            "fingerprint": fingerprint,
            "resource_id": resource_id,
            "expire_at": datetime.now(timezone.utc) + _RETENTION,
        })


def commit_creation(db, receipt, write):
    if receipt is None:
        batch = db.batch()
        resource_id = write(batch)
        batch.commit()
        return resource_id, True

    @firestore.transactional
    def commit(tx):
        existing = replay_created_resource(receipt, transaction=tx)
        if existing is not None:
            return existing, False
        resource_id = write(tx)
        store_created_resource(tx, receipt, resource_id)
        return resource_id, True

    return commit(db.transaction())


def delete_expired_creation_receipts(db):
    # Run with the existing janitor so a free-tier Firestore project can clean
    # expired receipts without enabling native TTL billing.
    if db is None:
        return 0
    expired = list(db.collection(_COLLECTION).where(
        filter=FieldFilter("expire_at", "<=", datetime.now(timezone.utc)),
    ).limit(100).stream())
    if not expired:
        return 0
    batch = db.batch()
    for snapshot in expired:
        # A client can reuse an expired key while the janitor is reading it.
        batch.delete(snapshot.reference, option=db.write_option(last_update_time=snapshot.update_time))
    try:
        batch.commit()
    except FailedPrecondition:
        return 0  # The next pass re-reads each receipt before attempting deletion.
    return len(expired)
