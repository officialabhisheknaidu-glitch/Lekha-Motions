"""DPDP entry points, without network access or a live database."""

import json
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import MagicMock, patch

from fastapi import HTTPException
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import main

security = main.request_security
version = security.POLICY_VERSION
profile = {"adult_confirmed": True, "accepted_terms_version": version, "accepted_privacy_version": version}


def test_payment_network_waits_are_bounded():
    from unittest.mock import patch
    from payments_api import PaymentSession

    with patch("requests.Session.request") as request:
        for supplied, expected in (({}, (5, 20)), ({"timeout": None}, (5, 20)), ({"timeout": 3}, 3)):
            PaymentSession().request("GET", "https://example.invalid", **supplied)
            assert request.call_args.kwargs["timeout"] == expected


class PrivacyControls(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(main.app)
        self.db = MagicMock()
        self.ref = self.db.collection.return_value.document.return_value
        self.snapshot = self.ref.get.return_value
        self.snapshot.exists = True
        self.snapshot.to_dict.return_value = {}
        self.token = self.enterContext(patch.object(main.firebase_admin_setup, "verify_token", return_value={
            "uid": "owner", "email": "owner@example.com", "email_verified": True,
        }))
        self.enterContext(patch.object(main.firebase_admin_setup, "get_db", return_value=self.db))
        self.enterContext(patch.object(main.request_guards, "_check_rate", return_value=(True, 0, 1)))
        self.enterContext(patch.object(main.observability, "_track_event"))
        self.audit = self.enterContext(patch.object(main.observability, "_audit_action"))
        self.alert = self.enterContext(patch.object(main.observability, "_send_alert"))

    def test_existing_and_new_account_cannot_bypass_declaration(self):
        grant = {"consent_granted": True, "terms_version": version, "privacy_version": version}
        for exists in (True, False):
            self.snapshot.exists = exists
            for values in ({}, grant, {**grant, "adult_confirmed": False}, {"adult_confirmed": True},
                           {**grant, "adult_confirmed": True, "terms_version": "old"}):
                response = self.client.post("/api/account-bootstrap", json={"id_token": "token", **values})
                self.assertEqual(response.status_code, 403, response.text)
                self.assertEqual(response.json()["detail"]["code"], "adult_confirmation_required")
        self.ref.create.assert_not_called()
        self.ref.set.assert_not_called()
        self.ref.update.assert_not_called()

    def test_strings_are_not_declarations(self):
        result = self.client.post("/api/account-bootstrap", json={"id_token": "x", "adult_confirmed": "yes"})
        self.assertEqual(result.status_code, 422)

    def test_media_checks_server_profile_even_with_valid_token(self):
        with patch.object(main.settings, "_IS_PRODUCTION", True), patch.object(security, "_assert_account_not_deleting"):
            with self.assertRaises(HTTPException) as error:
                security._authenticate_media_request("valid")
            self.assertEqual(error.exception.status_code, 403)
            self.snapshot.to_dict.return_value = profile
            self.assertEqual(security._authenticate_media_request("valid")["uid"], "owner")
            self.ref.get.side_effect = RuntimeError("offline")
            with self.assertRaises(HTTPException) as error:
                security._authenticate_media_request("valid")
            self.assertEqual(error.exception.status_code, 503)

    def nominate(self, nominees, permission=True):
        return self.client.post("/api/account-nominees", json={
            "id_token": "token", "nominees": nominees, "permission_confirmed": permission, "uid": "someone-else",
        })

    def test_nominations_are_owner_only_replaceable_and_revocable(self):
        contact = {"name": "  Test   Nominee ", "email": "Nominee@example.com"}
        response = self.nominate([contact])
        self.assertEqual(response.status_code, 200, response.text)
        self.db.collection.assert_called_with("users")
        self.db.collection.return_value.document.assert_called_with("owner")
        self.assertEqual(self.ref.update.call_args.args[0]["privacy_nominees"],
                         [{"name": "Test Nominee", "email": "nominee@example.com"}])
        self.assertNotIn("nominee@example.com", str(self.audit.call_args))
        self.assertEqual(self.nominate([], False).status_code, 200)
        self.assertEqual(self.ref.update.call_args.args[0]["privacy_nominees"], [])
        self.ref.create.assert_not_called()

    def test_bad_nominees_do_not_write(self):
        person = {"name": "A", "email": "a@example.com"}
        for rows in ([person, person], [person] * 6, [{**person, "email": "owner@example.com"}],
                     [{**person, "email": "invalid"}], [{**person, "name": "  "}] ):
            self.assertEqual(self.nominate(rows).status_code, 422)
        self.assertEqual(self.nominate([person], False).status_code, 422)
        self.snapshot.exists = False
        self.assertEqual(self.nominate([person]).status_code, 409)
        self.token.return_value = None
        self.assertEqual(self.nominate([person]).status_code, 401)
        self.ref.update.assert_not_called()

    def test_privacy_ticket_deadlines_and_minimal_alert(self):
        for issue in ("Privacy grievance", "Nominee request", "Child data removal", "Privacy or video data", "Account deletion"):
            result = self.client.post("/api/support-request", json={
                "account_email": "contact@example.com", "issue_type": issue,
                "description": "Private details", "browser_device": "Not requested",
            })
            self.assertEqual(result.status_code, 200, result.text)
            data = self.ref.set.call_args.args[0]
            received = datetime.fromisoformat(data["received_at"])
            self.assertEqual(data["queue"], "privacy")
            self.assertEqual(datetime.fromisoformat(data["respond_by"]), received + timedelta(days=30))
            self.assertEqual(datetime.fromisoformat(data["acknowledge_by"]), received + timedelta(hours=48))
            self.assertEqual(data["respond_by"], result.json()["respond_by"])
            self.assertFalse(data["user_agent"])
            self.assertNotIn("contact@example.com", str(self.alert.call_args))
            self.assertNotIn("Private details", str(self.alert.call_args))

    def test_complaint_copy_and_calendar_month_deadlines(self):
        with patch.object(main.observability, "_utcnow", return_value=datetime(2027, 1, 31, 8, 30)):
            response = self.client.post("/api/support-request", json={
                "account_email": "Person@example.com", "issue_type": "Consumer complaint",
                "description": "  Please review this complaint.  ", "payment_id": "unrelated",
                "job_id": "unrelated", "media_details": "unrelated",
            })
        self.assertEqual(response.status_code, 200, response.text)
        self.assertIn("no-store", response.headers["cache-control"])
        stored = self.ref.set.call_args.args[0]
        self.assertEqual(stored["acknowledge_by"], "2027-02-02T08:30:00Z")
        self.assertEqual(stored["resolve_by"], "2027-02-28T08:30:00Z")
        self.assertEqual(response.json()["report"], {
            "account_email": "person@example.com", "issue_type": "Consumer complaint",
            "description": "Please review this complaint.", "payment_id": "",
            "job_id": "", "media_details": "", "browser_device": "",
        })
        self.assertTrue(all(stored[k] == v for k, v in response.json()["report"].items()))
        self.assertFalse(stored["user_agent"])
        self.assertNotIn("Please review", str(self.alert.call_args))

    def test_refund_keeps_only_relevant_optional_fields(self):
        response = self.client.post("/api/support-request", json={
            "account_email": "client@example.com", "issue_type": "Refund",
            "description": "Duplicate purchase", "payment_id": "pay_test",
            "browser_device": "private", "media_details": "private",
        })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["report"]["payment_id"], "pay_test")
        self.assertNotIn("private", str(response.json()["report"]))

    def test_provider_review_is_retry_safe_and_excludes_content(self):
        from google.api_core.exceptions import AlreadyExists
        self.ref.create.side_effect = [None, AlreadyExists("exists")]
        for _ in range(2):
            main.account_api._queue_processor_review(self.db, "owner")
        self.alert.assert_called_once()
        record = self.ref.create.call_args.args[0]
        self.assertEqual(record["queue"], "privacy")
        self.assertEqual(record["status"], "open")
        self.assertNotIn("email", record)
        self.assertNotIn("owner", str(self.alert.call_args))
        self.assertEqual(self.ref.create.call_args_list[0].args[0]["ticket_id"], record["ticket_id"])

    def test_receipt_only_after_successful_deletion_to_verified_identity(self):
        self.snapshot.exists = False
        with (patch.object(main.account_api, "_assert_no_owned_workspaces"),
              patch.object(main.firebase_admin_setup, "delete_user_exports", return_value=1),
              patch.object(main.firebase_admin_setup, "delete_user_uploads", return_value=1),
              patch.object(main.account_api.firebase_auth, "delete_user") as remove,
              patch.object(main.account_api.transactional_email, "send_deletion_confirmation") as receipt):
            remove.side_effect = RuntimeError("offline")
            result = self.client.post("/api/account-delete", json={"id_token": "token"})
            self.assertEqual(result.status_code, 500)
            receipt.assert_not_called()
            remove.side_effect = None
            receipt.side_effect = RuntimeError("mail unavailable")
            result = self.client.post("/api/account-delete", json={"id_token": "token"})
            self.assertEqual(result.status_code, 200)
            receipt.assert_called_once_with("owner@example.com")
            self.token.return_value["email_verified"] = False
            self.assertEqual(self.client.post("/api/account-delete", json={"id_token": "token"}).status_code, 200)
            receipt.assert_called_once()

    def test_support_retries_do_not_alert_twice(self):
        from google.api_core.exceptions import AlreadyExists
        self.ref.create.side_effect = [None, AlreadyExists("duplicate")]
        data = {"account_email": "owner@example.com", "issue_type": "Privacy grievance", "description": "Help me remove a file"}
        def submit():
            return self.client.post("/api/support-request", json=data, headers={"Idempotency-Key": "submission"})
        first = submit()
        self.assertEqual(first.status_code, 200)
        self.snapshot.to_dict.return_value = self.ref.create.call_args.args[0]
        self.assertEqual(first.json(), submit().json())
        self.alert.assert_called_once()

    def test_ingress_separates_probes_and_resets(self):
        from fastapi import Request
        def admit(path, when=120):
            req = Request({"type": "http", "path": path, "headers": [], "client": ("203.0.113.7", 4567)})
            return main.request_guards.admit_ingress(req, when)
        with patch.object(main.request_guards, "_ingress_windows", {}):
            for _ in range(300):
                self.assertTrue(admit("/health"))
            self.assertFalse(admit("/health"))
            self.assertTrue(admit("/api/version"))
            self.assertTrue(admit("/health", 180))

    def test_structured_logs_and_errors_strip_request_material(self):
        raw = {"uid": "secret", "token": "secret", "detail": "https://example.com?token=secret",
               "more": [{"email": "secret"}], "status": 409}
        clean = main.observability._safe_fields(raw)
        self.assertNotIn("secret", str(clean))
        self.assertEqual(clean["status"], 409)
        event = main.observability.scrub_error_event({"request": raw, "breadcrumbs": raw,
            "exception": {"values": [{"type": "RuntimeError", "value": "secret",
                "stacktrace": {"frames": [{"lineno": 10, "vars": raw}]}}]}}, None)
        self.assertNotIn("secret", str(event))
        self.assertIn("RuntimeError", str(event))

    def test_calendar_year_and_expiry_configuration(self):
        with patch.object(main.observability, "datetime") as clock:
            clock.now.return_value = datetime(2027, 3, 1, tzinfo=timezone.utc)
            self.assertEqual(main.observability._retention_deadline(365), datetime(2028, 3, 1, tzinfo=timezone.utc))
        root = Path(__file__).resolve().parents[2]
        ttl = {row["collectionGroup"] for row in json.loads((root / "firestore.indexes.json").read_text())["fieldOverrides"]
               if row.get("ttl") and row["fieldPath"] == "expire_at"}
        self.assertTrue({"audit_logs", "support_requests", "transcription_jobs", "export_usage"} <= ttl)
        self.assertNotIn("account_deletions", ttl)
        for path in ("src/pages/Login.jsx", "src/pages/PrivacyPolicy.jsx", "src/pages/TermsAndConditions.jsx",
                     "landing-next/app/privacy/page.js", "landing-next/app/terms/page.js"):
            self.assertIn(version, (root / path).read_text(encoding="utf-8"))
