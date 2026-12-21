"""Offline release checks. Reports setting names only, never credential values."""
import argparse
from datetime import datetime
import os
import re

try:
    from .release_metadata import apply_platform_release_defaults
except ImportError:
    from release_metadata import apply_platform_release_defaults


REQUIRED = (
    "FIREBASE_SERVICE_ACCOUNT_JSON", "OPENAI_API_KEY",
    "SARVAM_API_KEY", "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET",
    "PAYMENT_RECONCILE_SECRET", "MEDIA_URL_SIGNING_SECRET", "REDIS_URL",
    "APP_RELEASE", "APP_BUILD_TIME", "RELEASE_VERSION", "ADMIN_EMAILS",
    "SECURITY_CONTACT_EMAIL", "PRIVACY_CONTACT_EMAIL", "ALLOWED_ORIGINS",
)


R2_REQUIRED = (
    "MEDIA_S3_ENDPOINT", "MEDIA_S3_BUCKET",
    "MEDIA_S3_ACCESS_KEY_ID", "MEDIA_S3_SECRET_ACCESS_KEY",
)


def required_storage_settings(env):
    """Railway and explicit R2 settings must never fall back to Firebase Storage."""
    use_r2 = bool(str(env.get("RAILWAY_ENVIRONMENT_ID", "")).strip()) or any(
        str(env.get(name, "")).strip() for name in R2_REQUIRED
    )
    names = R2_REQUIRED if use_r2 else ("FIREBASE_STORAGE_BUCKET",)
    return {name: str(env.get(name, "")).strip() for name in names}


def app_check_allowed_app_ids(env, *, required=False):
    """Validate the explicit web app identities without logging their values."""
    app_ids = frozenset(value.strip() for value in str(
        env.get("FIREBASE_APP_CHECK_ALLOWED_APP_IDS", "")
    ).split(",") if value.strip())
    if (required and not app_ids) or any(
        not re.fullmatch(r"1:[0-9]+:web:[0-9a-fA-F]+", value) for value in app_ids
    ):
        raise ValueError("FIREBASE_APP_CHECK_ALLOWED_APP_IDS must contain approved Firebase web app IDs")
    return app_ids


def validate_runtime(env, *, image_release=None, secret_version=None):
    env = dict(env)
    apply_platform_release_defaults(env)
    settings = {key: str(env.get(key, "")).strip() for key in REQUIRED}
    settings.update(required_storage_settings(env))
    errors = [f"Missing {key}" for key, value in settings.items() if not value]
    try:
        app_check_allowed_app_ids(env, required=True)
    except ValueError as error:
        errors.append(str(error))
    if secret_version is not None and not re.fullmatch(r"[1-9][0-9]*", str(secret_version)):
        errors.append("Secret Manager version must be a positive numeric version")
    release = str(env.get("APP_RELEASE", ""))
    if not re.fullmatch(r"[0-9a-f]{40}", release):
        errors.append("APP_RELEASE must be an immutable commit SHA")
    if image_release is not None and release != image_release:
        errors.append("Runtime APP_RELEASE does not match the image revision label")
    try:
        if datetime.fromisoformat(env.get("APP_BUILD_TIME", "").replace("Z", "+00:00")).tzinfo is None:
            errors.append("APP_BUILD_TIME must include its timezone")
    except ValueError:
        errors.append("APP_BUILD_TIME must be the artifact build timestamp")
    if "FIREBASE_STORAGE_BUCKET" in settings and env.get("GCS_MEDIA_BUCKET") and not re.fullmatch(r"[^\s@]+@[^\s@]+\.iam\.gserviceaccount\.com", env.get("GCS_SIGNING_SERVICE_ACCOUNT", "")):
        errors.append("GCS_SIGNING_SERVICE_ACCOUNT is required for private GCS downloads")
    origins = [value.strip() for value in env.get("ALLOWED_ORIGINS", "").split(",") if value.strip()]
    if not origins or any(not re.fullmatch(r"https://[^/\s*]+", value) for value in origins):
        errors.append("ALLOWED_ORIGINS must contain explicit HTTPS origins")
    for key in ("DEBUG_MODE", "DEV_MODE", "ALLOW_INMEMORY_STATE", "ALLOW_UNSCANNED_UPLOADS", "PUPPETEER_DISABLE_SANDBOX", "DISABLE_EXPORT_DAILY_LIMIT", "DISABLE_EXPORT_CREDIT_LIMIT"):
        if str(env.get(key, "")).lower() in {"1", "true", "yes"}:
            errors.append(f"Unsafe production setting: {key}")
    if errors:
        raise ValueError("Runtime preflight failed: " + "; ".join(errors))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--image-release", required=True)
    parser.add_argument("--secret-version", required=True)
    args = parser.parse_args()
    try:
        validate_runtime(os.environ, image_release=args.image_release, secret_version=args.secret_version)
    except ValueError as error:
        raise SystemExit(str(error)) from None
    print("Runtime preflight passed; no services changed")
