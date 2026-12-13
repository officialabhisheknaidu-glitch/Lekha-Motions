import pathlib
import sys
import unittest
from unittest.mock import Mock, patch

from fakeredis import FakeRedis
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))

from public_api import ApiKeyRateLimiter, create_public_api_router, settings


class BrokenRedis:
    def eval(self, *args):
        raise ConnectionError("Redis unavailable")


class ApiKeyRateLimitTests(unittest.TestCase):
    def test_instances_share_a_rolling_key_limit(self):
        shared = FakeRedis()
        with patch.object(settings, "_IS_PRODUCTION", True):
            first = ApiKeyRateLimiter(2, redis_client=shared, account_hourly_limit=3)
            second = ApiKeyRateLimiter(2, redis_client=shared, account_hourly_limit=3)
        with patch("public_api.time.time", return_value=10000):
            first.check("key-a", "account-a")
            second.check("key-a", "account-a")
            with self.assertRaises(HTTPException) as rejected:
                first.check("key-a", "account-a")
            self.assertEqual(rejected.exception.status_code, 429)
            second.check("key-b", "account-a")
            with self.assertRaises(HTTPException) as rejected:
                second.check("key-c", "account-a")
            self.assertEqual(rejected.exception.status_code, 429)
            second.check("key-d", "account-b")
        with patch("public_api.time.time", return_value=13601):
            first.check("key-a", "account-a")

    def test_key_issuance_is_limited_per_account_in_shared_redis(self):
        shared = FakeRedis()
        with patch.object(settings, "_IS_PRODUCTION", True):
            first = ApiKeyRateLimiter(redis_client=shared, issuance_hourly_limit=1)
            second = ApiKeyRateLimiter(redis_client=shared, issuance_hourly_limit=1)
        first.check_issuance("account-a")
        with self.assertRaises(HTTPException) as rejected:
            second.check_issuance("account-a")
        self.assertEqual(rejected.exception.status_code, 429)
        second.check_issuance("account-b")
        second.check("key-a", "account-a")

    def test_production_fails_closed_when_redis_is_unavailable(self):
        with patch.object(settings, "_IS_PRODUCTION", True), patch.object(settings, "REDIS_URL", ""):
            missing = ApiKeyRateLimiter(2)
            broken = ApiKeyRateLimiter(2, redis_client=BrokenRedis())
        for limiter in (missing, broken):
            with self.assertRaises(HTTPException) as rejected:
                limiter.check("key-a", "account-a")
            self.assertEqual(rejected.exception.status_code, 503)
            with self.assertRaises(HTTPException) as rejected:
                limiter.check_issuance("account-a")
            self.assertEqual(rejected.exception.status_code, 503)

    def test_creation_applies_issuance_limit_before_writing_another_key(self):
        db = Mock()
        app = FastAPI()
        with patch.dict("os.environ", {"PUBLIC_API_KEY_ISSUANCE_HOURLY_LIMIT": "1"}), \
                patch.object(settings, "REDIS_URL", ""), patch.object(settings, "_IS_PRODUCTION", False):
            app.include_router(create_public_api_router(
                authenticate_request=lambda request: {"uid": "account-a"},
                get_database=lambda: db,
                list_account_projects=Mock(),
                read_account_project=Mock(),
                load_export_job=Mock(),
            ))

        with TestClient(app) as client:
            created = client.post("/api/developer/api-keys", json={"name": "First key"})
            denied = client.post("/api/developer/api-keys", json={"name": "Second key"})
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.headers.get("Cache-Control"), "no-store")
        self.assertEqual(denied.status_code, 429)
        self.assertEqual(db.batch.return_value.create.call_count, 2)
        db.batch.return_value.commit.assert_called_once_with()


if __name__ == "__main__":
    unittest.main()
