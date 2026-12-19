"""Durable, account-scoped in-app notifications."""

from __future__ import annotations

import hashlib
import logging
import time
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Callable

from fastapi import APIRouter, HTTPException, Request
from google.cloud import firestore


COLLECTION = "user_notifications"


def notify_job_problem(database, uid, job_id, operation, status):
    """One best-effort notice per confirmed problem. Never expose provider errors."""
    titles = {
        ("export", "failed"): ("Video export failed", "Check your export history before trying again."),
        ("transcription", "failed"): ("Captioning failed", "Check the source video and try again."),
        ("transcription", "unknown"): ("Captioning was interrupted", "Contact support before starting another transcription."),
    }
    if database is None or not uid or not job_id or (operation, status) not in titles:
        return False
    title, advice = titles[operation, status]
    try:
        user = database.collection("users").document(uid)
        job = (database.collection("export_jobs").document(job_id) if operation == "export"
               else user.collection("transcription_jobs").document(job_id))
        fence = database.collection("account_deletions").document(uid)

        @firestore.transactional
        def save(tx):
            if fence.get(transaction=tx).exists:
                return False
            snapshot = job.get(transaction=tx)
            current = (snapshot.to_dict() or {}) if snapshot.exists else {}
            if current.get("status") != status:
                return False
            if operation == "export" and (current.get("uid") != uid or
                    user.collection("export_usage").document(job_id).get(transaction=tx).exists):
                return False
            attempt = current.get("retry_count", 0)
            key = hashlib.sha256(f"{uid}|{operation}|{job_id}|{attempt}|{status}".encode()).hexdigest()
            ref = database.collection(COLLECTION).document(key)
            if ref.get(transaction=tx).exists:
                return False
            tx.set(ref, {
                "id": key, "uid": uid, "kind": f"{operation}_{status}",
                "title": title, "message": f"{advice} Support reference {job_id[:100]}",
                "resource_id": job_id[:160], "action_url": "/helpandsupport",
                "created_at": time.time(), "read_at": None,
                "expire_at": datetime.now(timezone.utc) + timedelta(days=90),
            })
            return True

        return save(database.transaction())
    except Exception as error:
        logging.getLogger(__name__).warning("Job notification unavailable (%s)", type(error).__name__)
        return False


def create_notification(
    database: Any,
    uid: str,
    *,
    kind: str,
    title: str,
    message: str,
    action_url: str = "",
    resource_id: str = "",
) -> dict:
    if database is None or not uid:
        return {}
    notification_id = uuid.uuid4().hex
    record = {
        "id": notification_id,
        "uid": uid,
        "kind": kind[:64],
        "title": title[:160],
        "message": message[:500],
        "action_url": action_url[:500],
        "resource_id": resource_id[:160],
        "created_at": time.time(),
        "expire_at": datetime.now(timezone.utc) + timedelta(days=90),
        "read_at": None,
    }
    database.collection(COLLECTION).document(notification_id).set(record)
    return record


def create_notification_router(
    authenticate_request: Callable[[Request], dict],
    get_database: Callable[[], Any],
) -> APIRouter:
    router = APIRouter()

    def require_database():
        database = get_database()
        if database is None:
            raise HTTPException(503, "Notification storage is unavailable")
        return database

    @router.get("/api/notifications")
    def list_notifications(request: Request, limit: int = 30):
        uid = authenticate_request(request)["uid"]
        safe_limit = max(1, min(int(limit), 100))
        query = (
            require_database().collection(COLLECTION)
            .where("uid", "==", uid)
            .order_by("created_at", direction="DESCENDING")
            .limit(safe_limit)
        )
        items = []
        for snapshot in query.stream():
            value = snapshot.to_dict() or {}
            if value.get("uid") == uid:
                items.append(value)
        return {
            "success": True,
            "notifications": items,
            "unread_count": sum(1 for item in items if not item.get("read_at")),
        }

    @router.post("/api/notifications/{notification_id}/read")
    def mark_notification_read(notification_id: str, request: Request):
        uid = authenticate_request(request)["uid"]
        if not notification_id or len(notification_id) > 160:
            raise HTTPException(400, "Invalid notification id")
        reference = require_database().collection(COLLECTION).document(notification_id)
        snapshot = reference.get()
        value = snapshot.to_dict() if snapshot.exists else None
        if not value:
            raise HTTPException(404, "Notification not found")
        if value.get("uid") != uid:
            raise HTTPException(403, "Notification does not belong to this account")
        read_at = time.time()
        reference.update({"read_at": read_at})
        return {"success": True, "id": notification_id, "read_at": read_at}

    return router
