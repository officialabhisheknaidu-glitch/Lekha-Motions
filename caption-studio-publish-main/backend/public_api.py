"""Versioned public read API and revocable account API keys."""

from __future__ import annotations

import hashlib
import os
import secrets
import threading
import time
import uuid
from collections import defaultdict, deque
from typing import Any, Callable, Dict, Set

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field

try:
    from . import settings
except ImportError:  # Direct execution from backend/ remains supported.
    import settings

try:
    import redis
except ImportError:  # Local development without Redis remains supported.
    redis = None


ALLOWED_SCOPES = {"projects:read", "exports:read"}
API_KEY_PREFIX = "lk_live_"


class CreateApiKeyRequest(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    scopes: Set[str] = Field(default_factory=lambda: {"projects:read", "exports:read"}, min_length=1)


class ApiKeyRateLimiter:
    def __init__(
        self, hourly_limit: int = 1_000, redis_client=None, *,
        account_hourly_limit: int | None = None, issuance_hourly_limit: int = 10,
    ):
        self.hourly_limit = max(1, hourly_limit)
        self.account_hourly_limit = max(
            1, hourly_limit if account_hourly_limit is None else account_hourly_limit,
        )
        self.issuance_hourly_limit = max(1, issuance_hourly_limit)
        self._events: Dict[str, deque] = defaultdict(deque)
        self._lock = threading.Lock()
        self._strict = settings._IS_PRODUCTION
        redis_url = settings.REDIS_URL.strip()
        self._redis = redis_client if redis_client is not None else (
            redis.Redis.from_url(
                redis_url, decode_responses=True,
                socket_connect_timeout=1, socket_timeout=1,
            ) if redis is not None and redis_url else None
        )

    def check(self, key_id: str, uid: str) -> None:
        self._admit(((key_id, self.hourly_limit), (f"account:{uid}", self.account_hourly_limit)))

    def check_issuance(self, uid: str) -> None:
        self._admit(((f"issuance:{uid}", self.issuance_hourly_limit),))

    def _admit(self, quotas: tuple[tuple[str, int], ...]) -> None:
        now = time.time()
        limit_message = "Developer API hourly rate limit exceeded"
        if self._redis is not None:
            try:
                keys = [f"lekha:public-api-rate:{key}" for key, _ in quotas]
                allowed = self._redis.eval("""
                    for i, key in ipairs(KEYS) do
                        redis.call('ZREMRANGEBYSCORE', key, '-inf', tonumber(ARGV[1]) - 3600)
                        if redis.call('ZCARD', key) >= tonumber(ARGV[i + 2]) then return 0 end
                    end
                    for _, key in ipairs(KEYS) do
                        redis.call('ZADD', key, ARGV[1], ARGV[2])
                        redis.call('EXPIRE', key, 3600)
                    end
                    return 1
                """, len(keys), *keys, now, uuid.uuid4().hex, *(limit for _, limit in quotas))
            except Exception as exc:
                if self._strict:
                    raise HTTPException(503, "API key rate limiting is unavailable") from exc
            else:
                if not allowed:
                    raise HTTPException(429, limit_message, headers={"Retry-After": "60"})
                return
        elif self._strict:
            raise HTTPException(503, "API key rate limiting is unavailable")
        with self._lock:
            for key, limit in quotas:
                events = self._events[key]
                while events and events[0] <= now - 3600:
                    events.popleft()
                if len(events) >= limit:
                    raise HTTPException(429, limit_message, headers={"Retry-After": "60"})
            for key, _ in quotas:
                self._events[key].append(now)


def _hash_key(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def create_public_api_router(
    *,
    authenticate_request: Callable[[Request], dict],
    get_database: Callable[[], Any],
    list_account_projects: Callable[[Any, str], list],
    read_account_project: Callable[[Any, str, str], dict],
    load_export_job: Callable[[str], dict],
) -> APIRouter:
    router = APIRouter()
    key_limit = int(os.environ.get("PUBLIC_API_KEY_HOURLY_LIMIT", "1000"))
    limiter = ApiKeyRateLimiter(
        key_limit,
        account_hourly_limit=int(os.environ.get("PUBLIC_API_ACCOUNT_HOURLY_LIMIT", str(key_limit))),
        issuance_hourly_limit=int(os.environ.get("PUBLIC_API_KEY_ISSUANCE_HOURLY_LIMIT", "10")),
    )

    def database():
        value = get_database()
        if value is None:
            raise HTTPException(503, "Developer API storage is unavailable")
        return value

    def authenticate_api_key(request: Request, scope: str) -> dict:
        raw = (request.headers.get("x-api-key") or "").strip()
        if not raw.startswith(API_KEY_PREFIX) or len(raw) > 200:
            raise HTTPException(401, "A valid X-API-Key is required")
        key_hash = _hash_key(raw)
        snapshot = database().collection("api_keys").document(key_hash).get()
        record = snapshot.to_dict() if snapshot.exists else None
        if not record or not record.get("uid") or record.get("revoked_at"):
            raise HTTPException(401, "API key is invalid or revoked")
        if scope not in set(record.get("scopes") or []):
            raise HTTPException(403, f"API key requires {scope} scope")
        limiter.check(key_hash, record["uid"])
        return record

    @router.post("/api/developer/api-keys", status_code=201)
    def create_api_key(req: CreateApiKeyRequest, request: Request, response: Response):
        decoded = authenticate_request(request)
        uid = decoded["uid"]
        scopes = sorted(req.scopes)
        if any(scope not in ALLOWED_SCOPES for scope in scopes):
            raise HTTPException(422, "Unknown API key scope")
        limiter.check_issuance(uid)
        raw = API_KEY_PREFIX + secrets.token_urlsafe(32)
        key_hash = _hash_key(raw)
        key_id = uuid.uuid4().hex
        record = {
            "key_id": key_id,
            "uid": uid,
            "name": req.name.strip(),
            "scopes": scopes,
            "prefix": raw[:16],
            "created_at": time.time(),
            "revoked_at": None,
        }
        db = database()
        batch = db.batch()
        batch.create(db.collection("api_keys").document(key_hash), record)
        index_ref = db.collection("users").document(uid).collection("api_key_index").document(key_id)
        batch.create(index_ref, {
            **record,
            "key_hash": key_hash,
        })
        batch.commit()
        response.headers["Cache-Control"] = "no-store"
        return {"success": True, "api_key": raw, "key": {k: v for k, v in record.items() if k != "uid"}}

    @router.get("/api/developer/api-keys")
    def list_api_keys(request: Request):
        uid = authenticate_request(request)["uid"]
        rows = []
        for snapshot in database().collection("users").document(uid).collection("api_key_index").stream():
            value = snapshot.to_dict() or {}
            value.pop("key_hash", None)
            value.pop("uid", None)
            rows.append(value)
        rows.sort(key=lambda item: float(item.get("created_at") or 0), reverse=True)
        return {"success": True, "keys": rows}

    @router.delete("/api/developer/api-keys/{key_id}")
    def revoke_api_key(key_id: str, request: Request):
        uid = authenticate_request(request)["uid"]
        db = database()
        index_ref = db.collection("users").document(uid).collection("api_key_index").document(key_id)
        snapshot = index_ref.get()
        record = snapshot.to_dict() if snapshot.exists else None
        if not record:
            raise HTTPException(404, "API key not found")
        revoked_at = time.time()
        batch = db.batch()
        batch.update(db.collection("api_keys").document(record["key_hash"]), {"revoked_at": revoked_at})
        batch.update(index_ref, {"revoked_at": revoked_at})
        batch.commit()
        return {"success": True, "key_id": key_id, "revoked_at": revoked_at}

    @router.get("/api/v1/projects")
    def public_list_projects(request: Request):
        principal = authenticate_api_key(request, "projects:read")
        return {"object": "list", "data": list_account_projects(database(), principal["uid"])}

    @router.get("/api/v1/projects/{project_id}")
    def public_get_project(project_id: str, request: Request):
        principal = authenticate_api_key(request, "projects:read")
        project = read_account_project(database(), principal["uid"], project_id)
        if not project.get("draft"):
            raise HTTPException(404, "Project not found")
        return {"object": "project", **project}

    @router.get("/api/v1/exports/{job_id}")
    def public_get_export(job_id: str, request: Request):
        principal = authenticate_api_key(request, "exports:read")
        job = load_export_job(job_id) or {}
        if not job:
            raise HTTPException(404, "Export job not found")
        if job.get("uid") != principal["uid"]:
            raise HTTPException(403, "Export job does not belong to this API key")
        return {
            "object": "export",
            "id": job_id,
            "status": job.get("status", "unknown"),
            "created_at": job.get("queue_entered_at") or job.get("started_at"),
            "completed_at": job.get("completed_at"),
            "result": job.get("payload") if job.get("status") == "completed" else None,
            "error": "Export failed. Retry the request." if job.get("error") else None,
        }

    return router
