"""Offline tests only. All replicas, upstream limits and queue states are simulated."""
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace
from unittest.mock import Mock

import fakeredis
import pytest
from rq import Queue
from fastapi import HTTPException

from backend import traffic_control as traffic
from backend.provider_health import ProviderCircuitBreaker
from backend.queue_admission import enqueue_bounded_across_queues, PENDING_WORK_LEDGER_KEY
from backend.rendering.capacity import estimate_render_capacity


@pytest.mark.parametrize("fps", [24, 30, 60])
@pytest.mark.parametrize("style", [{}, {"template_id": "t01"}])
def test_resolution_order_and_maximum_fit(monkeypatch, style, fps):
    for name in ("EXPORT_ASS_WORK_RATIO", "EXPORT_DOM_WORK_RATIO"):
        monkeypatch.delenv(name, raising=False)
    for duration in (60, 180):
        low, hd, ultra = [estimate_render_capacity(duration, dict(style=style, fps=fps, quality=q))
                          for q in ("720p", "1080p", "4k")]
        assert low["estimated_render_seconds"] < hd["estimated_render_seconds"]
        assert hd["estimated_render_seconds"] < ultra["estimated_render_seconds"] <= 3000
        assert ultra["render_class"] != "fast"


def test_api_requires_sustained_pressure_and_sleep_before_downscale(monkeypatch):
    conn = fakeredis.FakeRedis()
    service = Mock()
    service.state.return_value = (1, "SUCCESS")
    monkeypatch.delenv("API_AUTOSCALE_ENABLED", raising=False)
    def run(t, idle=False):
        return traffic.reconcile_api(conn, service=service, now=t, idle=idle)
    assert run(900) == "disabled"
    monkeypatch.setenv("API_AUTOSCALE_ENABLED", "1")
    monkeypatch.setenv("API_AUTOSCALE_MAX_REPLICAS", "9")
    assert [run(t) for t in (900, 900, 915, 945, 960)] == ["observing"] * 5
    assert run(975) == "scaled_up"
    service.resize.assert_called_once_with(2)
    assert run(975) == "cooldown"
    conn.delete(traffic.API.lock)
    service.state.return_value = (2, "SUCCESS")
    assert run(975) == "unchanged"
    conn.delete(traffic.API.lock)
    assert run(2000, True) == "unchanged"
    service.state.return_value = (2, "SLEEPING")
    conn.delete(traffic.API.lock)
    assert run(2000, True) == "scaled_down"
    service.resize.assert_called_with(1)


def test_sample_across_api_replicas(monkeypatch):
    state = SimpleNamespace(_rq_redis_client=fakeredis.FakeRedis(), _export_queues={},
                            _transcription_queue=None, _media_scan_queue=None)
    metrics = Mock()
    check = Mock()
    monkeypatch.setattr(traffic, "check_queue_age", check)
    for _ in range(10):
        traffic.sample(state, metrics, False)
    check.assert_called_once()
    assert not traffic.track_request("/api/health/readiness")
    assert traffic.track_request("/api/export")


def test_alert_after_90_seconds_not_before():
    alerts = Mock()
    for age in [89, 90]:
        traffic.check_queue_age([SimpleNamespace(name="video")], snapshot=lambda *_: (1, age), alert=alerts)
    alerts.assert_called_once()


def test_100_mixed_concurrent_submissions_preserve_work_budget():
    conn = fakeredis.FakeRedis()
    queues = [Queue(name, connection=conn) for name in ("fast", "normal", "heavy")]
    def submit(i):
        profile = estimate_render_capacity(60, dict(quality=["720p","1080p","4k"][i % 3],
                                                   style={"template_id": "t01"} if i % 2 else {}))
        target = queues[["fast","normal","heavy"].index(profile["render_class"])]
        try:
            enqueue_bounded_across_queues(target, queues, 80, max_pending_work_seconds=3000,
                estimated_work_seconds=profile["estimated_render_seconds"],
                func="operator.add", args=(1, 2), job_id=f"load-{i}")
            return True
        except HTTPException as exc:
            assert exc.status_code in (429, 503)
            assert int(exc.headers["Retry-After"]) > 0
            return False
    with ThreadPoolExecutor(20) as pool:
        admitted = sum(pool.map(submit, range(100)))
    assert 0 < admitted == sum(q.count for q in queues) == conn.hlen(PENDING_WORK_LEDGER_KEY)
    assert sum(map(int, conn.hvals(PENDING_WORK_LEDGER_KEY))) <= 3000


def test_actual_speech_requests_counted_across_workers(monkeypatch):
    monkeypatch.delenv("REDIS_URL", raising=False)
    monkeypatch.setenv("SARVAM_SPEECH_RPM", "2")
    conn = fakeredis.FakeRedis()
    now = [119]
    a, b = [ProviderCircuitBreaker(clock=lambda: now[0]) for _ in range(2)]
    a._redis = b._redis = conn
    a.reserve_speech("sarvam", 29)
    b.reserve_speech("sarvam", 4.5)
    now[0] += 1
    with pytest.raises(RuntimeError):
        a.reserve_speech("sarvam", 5)
    assert conn.hgetall("lekha:speech:0:sarvam") == {b"attempts": b"2", b"audio_ms": b"33500"}
    now[0] += 60
    b.reserve_speech("sarvam", 1)
    assert conn.hget("lekha:speech:0:sarvam", "attempts") == b"3"
