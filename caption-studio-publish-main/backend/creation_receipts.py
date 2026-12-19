"""Commit one-use creation receipts in the same Firestore batch as the resource."""
import hashlib
import json
import re
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from google.api_core.exceptions import AlreadyExists, Conflict


def creation_batch(db, request, uid, operation):
    key = request.headers.get("Idempotency-Key", "").strip()
    if not re.fullmatch(r"[A-Za-z0-9:._-]{1,200}", key):
        raise HTTPException(400, "A valid Idempotency-Key is required.")
    scope = json.dumps([uid, operation, key], separators=(",", ":")).encode()
    ref = db.collection("creation_receipts").document(hashlib.sha256(scope).hexdigest())
    batch = db.batch()
    # create() is conditional on absence, including across concurrent replicas.
    # Never persist the request, raw key, invitation token or response.
    batch.create(ref, {"expire_at": datetime.now(timezone.utc) + timedelta(hours=24)})
    return batch


def commit_creation(batch):
    try:
        batch.commit()
    except (AlreadyExists, Conflict) as error:
        raise HTTPException(409, "Already created. Refresh the list before starting a new request.") from error
