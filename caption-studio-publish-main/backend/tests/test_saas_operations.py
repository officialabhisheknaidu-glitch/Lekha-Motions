import json
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from backend import admin_api, firebase_admin_setup as storage
from backend import notifications
from backend.cost_reconciliation import CostReconciliationRequest, build_cost_reconciliation
from scripts.analyze_export_observations import daily_hosting, daily_jobs, summarize


class OperationsTests(unittest.TestCase):
    def test_job_notices_require_a_durable_failure_and_skip_retries_or_deleted_accounts(self):
        db = MagicMock()
        refs = {}
        def collection(name):
            def document(key):
                if (name, key) not in refs:
                    ref = MagicMock()
                    ref.get.return_value.exists = False
                    refs[name, key] = ref
                return refs[name, key]
            return SimpleNamespace(document=document)
        db.collection.side_effect = collection
        user = collection("users").document("u")
        user.collection.side_effect = collection
        job = collection("export_jobs").document("j").get.return_value
        job.exists = True
        job.to_dict.return_value = {"status": "failed", "uid": "u", "error": "private-provider-error"}
        def notice(op="export", status="failed"):
            with patch.object(notifications.firestore, "transactional", lambda callback: callback):
                return notifications.notify_job_problem(db, "u", "j", op, status)
        db.transaction.return_value.set.side_effect = lambda ref, data: setattr(ref.get.return_value, "exists", True)
        self.assertFalse(notice(status="retrying"))
        job.to_dict.return_value["status"] = "completed"
        self.assertFalse(notice())
        job.to_dict.return_value["status"] = "failed"
        usage = collection("export_usage").document("j").get.return_value
        usage.exists = True
        self.assertFalse(notice())
        usage.exists = False
        self.assertTrue(notice())
        self.assertFalse(notice())
        db.transaction.return_value.set.assert_called_once()
        self.assertNotIn("private-provider-error", str(db.transaction.return_value.set.call_args.args[1]))
        transcript = collection("transcription_jobs").document("j").get.return_value
        transcript.exists = True
        transcript.to_dict.return_value = {"status": "unknown"}
        fence = collection("account_deletions").document("u").get.return_value
        fence.exists = True
        self.assertFalse(notice("transcription", "unknown"))
        fence.exists = False
        self.assertTrue(notice("transcription", "unknown"))

    def test_explicit_delete_sweeps_only_this_sources_exports(self):
        source = "123e4567-e89b-12d3-a456-426614174000"
        prefix = f"exports/demo/export_{source}_"
        with (patch.object(storage, "s3_is_configured", return_value=True),
              patch.object(storage, "iter_s3_objects", return_value=[{"Key": prefix + "old.mp4"}]) as objects,
              patch.object(storage, "delete_s3_file", return_value=True) as remove):
            self.assertEqual(storage.delete_user_exports("demo", file_id=source), 1)
            objects.assert_called_once_with(prefix=prefix)
            remove.assert_called_once_with(prefix + "old.mp4")
            self.assertIsNone(storage.delete_user_exports("demo", file_id="../bad"))
            objects.return_value = [{"Key": "exports/someone-else/file.mp4"}]
            self.assertIsNone(storage.delete_user_exports("demo", file_id=source))
            self.assertEqual(remove.call_count, 1)

    def test_unfinished_upload_failure_keeps_retry_pointer_and_continues(self):
        db = MagicMock()
        intents = [MagicMock(), MagicMock()]
        for i, item in enumerate(intents):
            item.to_dict.return_value = {"remote_path": f"uploads/demo/{i}", "status": "pending"}
        db.collection.return_value.where.return_value.limit.return_value.stream.return_value = intents
        stats = {}
        with (patch.object(storage, "get_db", return_value=db),
              patch.object(storage, "delete_from_firebase_storage", side_effect=[False, True]),
              patch.object(storage, "_delete_orphaned_firebase_objects", return_value=0)):
            storage.delete_expired_uploads(stats=stats)
        intents[0].reference.delete.assert_not_called()
        intents[1].reference.delete.assert_called_once()
        self.assertEqual(stats["failed"], 1)

    def test_admin_only_review_returns_no_private_customer_fields(self):
        app = FastAPI()
        app.include_router(admin_api.router)
        client = TestClient(app)
        with (patch.object(admin_api.request_security, "_is_admin_token", return_value=False) as auth,
              patch.object(storage, "get_db") as db, patch.object(admin_api.app_state, "_redis_client") as redis):
            self.assertEqual(client.get("/api/admin/operations-review").status_code, 403)
            db.assert_not_called()
            auth.return_value = True
            redis.get.return_value = '{"status":"complete","private":"secret"}'
            case = SimpleNamespace(id="SUP-1", to_dict=lambda: {"description": "secret", "account_email": "secret",
                                   "queue": "privacy", "status": "open", "respond_by": "2026-12-30"})
            query = db.return_value.collection.return_value.where.return_value.select.return_value
            query.limit.return_value.stream.return_value = [case] * 26
            response = client.get("/api/admin/operations-review")
            self.assertNotIn("secret", response.text)
            self.assertIn("no-store", response.headers["cache-control"])
            result = response.json()
            self.assertEqual(len(result["cases"]), 25)
            self.assertTrue(result["more"])
            self.assertEqual(result["cases"][0]["due"], "2026-12-30")
            self.assertEqual(result["backups"][0]["status"], "complete")
            db.side_effect = RuntimeError("offline")
            self.assertIsNone(client.get("/api/admin/operations-review").json()["cases"])

    def test_unknown_backup_does_not_look_successful(self):
        redis = MagicMock()
        redis.get.side_effect = [ConnectionError(), "1"]
        states = admin_api.recent_backup_status(redis, datetime(2026, 12, 11))
        self.assertEqual([row["status"] for row in states], ["unknown", "unknown"])

    def test_missing_expiry_schedule_rolls_back_r2(self):
        with (tempfile.TemporaryDirectory() as folder, patch.object(storage, "s3_is_configured", return_value=True),
              patch.object(storage, "upload_s3_file"), patch.object(storage, "delete_s3_file") as delete,
              patch.object(storage, "get_db", return_value=None), patch.object(storage, "s3_signed_download_url") as sign):
            media = Path(folder) / "sample.mp4"
            media.write_bytes(b"fixture")
            self.assertIsNone(storage.upload_to_firebase_storage(str(media), "exports/demo/sample.mp4", export_directory=folder))
            delete.assert_called_once_with("exports/demo/sample.mp4")
            sign.assert_not_called()

    def test_daily_costs_include_failed_work_and_leave_missing_values_unknown(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "hosting.json"
            path.write_text(json.dumps({"date": "2026-12-11", "currency": "USD", "service_cost_usd":
                                        {"railway": 2, "cloudflare_r2": 0.5}}))
            bill = daily_hosting(path)
        rows = [{"timestamp": "2026-12-11T18:00:00Z", "job_id": "1", "status": "completed"},
                {"timestamp": "2026-12-11T19:00:00Z", "job_id": "2", "status": "failed"},
                {"timestamp": "2026-12-12T00:00:00Z", "job_id": "3", "status": "completed"}]
        invoices = [dict(provider=p, currency="USD", original_net_cost=1, net_cost_usd=1,
                         invoice_id="day", source_sha256="a"*64) for p in ("openai", "sarvam")]
        business = dict(gross_revenue_inr=600, marketing_spend_inr=40, refunds_inr=10, sales_tax_inr=50,
                        payment_fees_inr=20, source_sha256="b"*64)
        data = summarize(list(daily_jobs(rows, bill)), billing=bill, provider_billing=invoices,
                         usd_to_inr_rate=80, business_evidence=business)
        def report():
            return build_cost_reconciliation("2026-12-11", CostReconciliationRequest.model_validate(data))
        self.assertEqual(report()["cost_per_successful_export_inr"], 360)
        self.assertEqual(report()["contribution_inr"], 120)
        self.assertEqual(report()["failed"], 1)
        data["business_evidence"].pop("sales_tax_inr")
        self.assertIsNone(report()["contribution_inr"])
        data.update(completed=0, failed=2)
        self.assertIsNone(report()["cost_per_successful_export_inr"])
        data["provider_billing"].append(invoices[0])
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            report()
        data["provider_billing"].pop()
        data["billing"]["net_cost_usd"] = 100
        with self.assertRaisesRegex(ValueError, "infrastructure total"):
            report()
