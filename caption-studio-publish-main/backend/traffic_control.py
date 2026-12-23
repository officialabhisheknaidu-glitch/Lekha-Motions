"""Traffic-driven queue checks and opt-in bounded API replica changes.

No background polling while asleep. Only the maintenance service may shrink
the API, and only once Railway itself reports the service sleeping.
"""
import time
from concurrent.futures import ThreadPoolExecutor

from rq.job import Job
from rq.exceptions import NoSuchJobError

try:
    from . import render_autoscaling as scaling
    from .gcp_queue_metrics import queue_snapshot
except ImportError:
    import render_autoscaling as scaling
    from gcp_queue_metrics import queue_snapshot


# A job still queued after this long means no worker is taking work: the
# worker failed to wake, crashed on start, or every replica is busy.
QUEUE_AGE_ALERT_SECONDS = 90


def check_queue_age(queues, *, snapshot=None, alert=None):
    """Return the oldest queued job's age per queue; alert when one waits too long."""
    snapshot = snapshot or queue_snapshot
    ages = {}
    for queue in {getattr(item, "name", ""): item for item in queues if item is not None}.values():
        try:
            depth, oldest = snapshot(queue, Job)
        except NoSuchJobError:
            continue  # The head left the queue while the sample was in flight.
        ages[queue.name] = {"depth": depth, "oldest_seconds": oldest}
    stuck = {name: row for name, row in ages.items() if row["oldest_seconds"] >= QUEUE_AGE_ALERT_SECONDS}
    if stuck and alert is not None:
        detail = ", ".join(
            f"{name}: {row['depth']} waiting, oldest {row['oldest_seconds'] // 60} min"
            for name, row in sorted(stuck.items())
        )
        alert("queue_age", f"[Lekha] Jobs are waiting too long ({detail}). "
                           "Check that the Railway workers wake and stay healthy.")
    return ages


API = scaling.ScaledService("api", "lekha-api", "lekha:api_scaling:",
                            "API_AUTOSCALE_ENABLED", "API_AUTOSCALE_SERVICE_ID",
                            "API_AUTOSCALE_MAX_REPLICAS")
SAMPLE_SECONDS = 15
# Pressure must persist across three windows. Rate limits and auth run upstream.
BUSY_CONCURRENCY = 24
_pool = ThreadPoolExecutor(max_workers=1, thread_name_prefix="traffic-check")
_pending = None
_last_sample = None
_active = 0
_busy_completions = 0


def track_request(path):
    return path.startswith("/api/") and not path.startswith(("/api/health", "/api/v1/version"))


def begin():
    global _active
    _active += 1


def finish(state, metrics):
    """Called on the event loop. Never wait for Redis, Railway or alert delivery."""
    global _active, _busy_completions, _last_sample, _pending
    if _active >= BUSY_CONCURRENCY:
        _busy_completions += 1
    _active -= 1
    now = time.monotonic()
    if _last_sample is not None and now - _last_sample < SAMPLE_SECONDS:
        return
    if _pending is not None and not _pending.done():
        return
    busy = (_last_sample is not None and now - _last_sample < 2 * SAMPLE_SECONDS
            and _busy_completions >= BUSY_CONCURRENCY)
    _busy_completions = 0
    _last_sample = now
    try:
        _pending = _pool.submit(sample, state, metrics, busy)
    except RuntimeError:
        return  # Shutting down.


def sample(state, metrics, busy):
    connection = state._rq_redis_client
    if connection is None:
        return
    try:
        if connection.set("lekha:queues:sample", "1", nx=True, ex=SAMPLE_SECONDS):
            queues = [*state._export_queues.values(), state._transcription_queue, state._media_scan_queue]
            check_queue_age(queues, alert=metrics._send_alert_once)
    except Exception as error:
        metrics._json_log("warning", "queue_check_failed", error_type=type(error).__name__)
    if busy:
        try:
            result = reconcile_api(connection)
            if result == "scaled_up":
                metrics._json_log("info", "api_scaled_up")
        except Exception as error:
            metrics._json_log("warning", "api_scaling_failed", error_type=type(error).__name__)
            metrics._send_alert_once("api_scaling", "API scale-up failed. Check Railway capacity.")


def reconcile_api(connection, *, idle=False, service=None, now=None):
    """Redis deduplicates signals and resizes across processes and deployments."""
    if connection is None or not API.enabled():
        return "disabled"
    now = int(time.time() if now is None else now)
    window = now // SAMPLE_SECONDS
    if not idle:
        key = API.prefix + "busy:"
        connection.set(key + str(window), "1", ex=SAMPLE_SECONDS * 4)
        if not all(connection.mget([key + str(window - i) for i in (1, 2)])):
            return "observing"
    # Let the lease expire even on failure. Avoid a control-plane retry storm
    # during deployment and never unlock a lease acquired by another instance.
    if not connection.set(API.lock, "1", nx=True, ex=120):
        return "cooldown"
    if idle and now - int(connection.get(API.last_change) or 0) < 900:
        return "cooldown"
    if service is None:
        service = scaling.RailwayScaledService(API, required_grace=300)
    current, status = service.state()
    if idle:
        if status != "SLEEPING" or current <= 1:
            return "unchanged"
        desired = 1
    else:
        if status != "SUCCESS" or current >= min(2, API.max_replicas()):
            return "unchanged"
        desired = current + 1
    service.resize(desired)
    connection.set(API.last_change, str(now), ex=3600)
    return "scaled_down" if idle else "scaled_up"
