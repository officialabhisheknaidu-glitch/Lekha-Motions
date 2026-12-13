"""Durable replay receipts for record-creating API requests."""

from datetime import datetime, timedelta, timezone
import hashlib
import json
import re

from fastapi import HTTPException
from google.cloud import firestore


def _digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def creation_receipt(db, uid, operation, headers, inputs):
    key = (headers.get("x-idempotency-key") or headers.get("idempotency-key") or "").strip()
    if not key:
        return None
    if len(key) > 128 or not re.fullmatch(r"[A-Za-z0-9._:-]+", key):
        raise HTTPException(400, "Invalid idempotency key")
    ref = db.collection("creation_receipts").document(_digest([uid, operation, key]))
    return ref, _digest(inputs)


def replay_created_resource(receipt, transaction=None):
    if receipt is None:
        return None
    ref, fingerprint = receipt
    snapshot = ref.get(transaction=transaction)
    if not snapshot.exists:
        return None
    stored = snapshot.to_dict() or {}
    if stored.get("fingerprint") != fingerprint:
        raise HTTPException(409, "This idempotency key was used with different data")
    resource_id = stored.get("resource_id")
    if not resource_id:
        raise HTTPException(503, "The original request could not be recovered")
    return resource_id


def store_created_resource(transaction, receipt, resource_id):
    if receipt is not None:
        ref, fingerprint = receipt
        transaction.create(ref, {
            "fingerprint": fingerprint,
            "resource_id": resource_id,
            "expire_at": datetime.now(timezone.utc) + timedelta(days=7),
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
