"""Kiểm tra background training và auto-reload qua /admin/train."""

from __future__ import annotations

import threading
import time
from pathlib import Path

from fastapi.testclient import TestClient

from src.config import settings
from src.main import app
from src.routers import admin
from src.trainer import (
    TRAIN_TARGETS,
    VALID_TRAIN_KEYS,
    ModelTrainer,
    TrainTarget,
    _default_run_script,
)


def _wait_until_idle(client: TestClient, headers: dict[str, str], timeout: float = 5.0) -> dict:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        data = client.get("/admin/train/status", headers=headers).json()
        if not data["running"]:
            return data
        time.sleep(0.02)
    raise AssertionError("Trainer did not finish within timeout")


def test_train_endpoints_require_internal_token(monkeypatch):
    monkeypatch.setattr(settings, "internal_token", "secret-train-token")
    client = TestClient(app)

    assert client.get("/admin/train/status").status_code == 401
    assert client.post("/admin/train").status_code == 401
    assert client.post("/admin/train", json={"key": "featured"}).status_code == 401


def test_train_status_initial_and_invalid_key(monkeypatch):
    monkeypatch.setattr(settings, "internal_token", "test-token")
    fake_trainer = ModelTrainer(
        run_script=lambda _target: (True, None),
        reload_model=lambda _key: (True, None),
        sync_data=lambda: {},
    )
    monkeypatch.setattr(admin, "trainer", fake_trainer)
    headers = {"X-Internal-Token": "test-token"}
    client = TestClient(app)

    initial = client.get("/admin/train/status", headers=headers)
    assert initial.status_code == 200
    assert initial.json() == {
        "running": False,
        "current_key": None,
        "started_at": None,
        "finished_at": None,
        "results": {},
    }

    assert client.post("/admin/train?key=not_a_model", headers=headers).status_code == 400
    assert client.post("/admin/train", json={"key": "unknown"}, headers=headers).status_code == 400


def test_train_single_model_body_and_query_auto_reload(monkeypatch):
    monkeypatch.setattr(settings, "internal_token", "test-token")
    trained: list[str] = []
    reloaded: list[str] = []

    def fake_run(target: TrainTarget) -> tuple[bool, str | None]:
        trained.append(target.key)
        return True, None

    def fake_reload(key: str) -> tuple[bool, str | None]:
        reloaded.append(key)
        return True, None

    fake_trainer = ModelTrainer(run_script=fake_run, reload_model=fake_reload, sync_data=lambda: {})
    monkeypatch.setattr(admin, "trainer", fake_trainer)
    headers = {"X-Internal-Token": "test-token"}
    client = TestClient(app)

    # JSON body
    resp = client.post("/admin/train", json={"key": "featured"}, headers=headers)
    assert resp.status_code == 202
    body = resp.json()
    assert body["running"] is True
    assert body["started_at"] is not None
    assert list(body["results"].keys()) == ["featured"]

    done = _wait_until_idle(client, headers)
    assert done["running"] is False
    assert done["current_key"] is None
    assert done["finished_at"] is not None
    assert done["results"]["featured"]["status"] == "success"
    assert done["results"]["featured"]["error"] is None
    assert done["results"]["featured"]["finished_at"] is not None

    # Query param
    resp2 = client.post("/admin/train?key=similar", headers=headers)
    assert resp2.status_code == 202
    done2 = _wait_until_idle(client, headers)
    assert done2["results"]["similar"]["status"] == "success"

    assert trained == ["featured", "similar"]
    assert reloaded == ["featured", "similar"]


def test_train_all_sequential_continues_on_error_and_reload_failure(monkeypatch):
    monkeypatch.setattr(settings, "internal_token", "test-token")
    trained: list[str] = []
    reloaded: list[str] = []

    def fake_run(target: TrainTarget) -> tuple[bool, str | None]:
        trained.append(target.key)
        if target.key == "bundles":
            return False, "Thiếu dữ liệu đơn hàng"
        return True, None

    def fake_reload(key: str) -> tuple[bool, str | None]:
        reloaded.append(key)
        if key == "search":
            return False, "File model hỏng"
        return True, None

    fake_trainer = ModelTrainer(run_script=fake_run, reload_model=fake_reload, sync_data=lambda: {})
    monkeypatch.setattr(admin, "trainer", fake_trainer)
    headers = {"X-Internal-Token": "test-token"}
    client = TestClient(app)

    resp = client.post("/admin/train", headers=headers)
    assert resp.status_code == 202

    done = _wait_until_idle(client, headers)
    assert trained == list(VALID_TRAIN_KEYS)
    assert reloaded == ["featured", "similar", "personalized", "search"]

    assert done["results"]["featured"]["status"] == "success"
    assert done["results"]["similar"]["status"] == "success"
    assert done["results"]["bundles"]["status"] == "error"
    assert done["results"]["bundles"]["error"] == "Thiếu dữ liệu đơn hàng"
    assert done["results"]["personalized"]["status"] == "success"
    assert done["results"]["search"]["status"] == "error"
    assert done["results"]["search"]["error"] == "File model hỏng"


def test_train_returns_409_when_already_running(monkeypatch):
    monkeypatch.setattr(settings, "internal_token", "test-token")
    started = threading.Event()
    release = threading.Event()

    def blocking_run(_target: TrainTarget) -> tuple[bool, str | None]:
        started.set()
        release.wait(timeout=5.0)
        return True, None

    fake_trainer = ModelTrainer(
        run_script=blocking_run,
        reload_model=lambda _key: (True, None),
        sync_data=lambda: {},
    )
    monkeypatch.setattr(admin, "trainer", fake_trainer)
    headers = {"X-Internal-Token": "test-token"}
    client = TestClient(app)

    first = client.post("/admin/train", json={"key": "featured"}, headers=headers)
    assert first.status_code == 202
    assert started.wait(timeout=2.0)

    conflict = client.post("/admin/train", json={"key": "similar"}, headers=headers)
    assert conflict.status_code == 409

    mid_status = client.get("/admin/train/status", headers=headers).json()
    assert mid_status["running"] is True
    assert mid_status["current_key"] == "featured"
    assert mid_status["results"]["featured"]["status"] == "running"

    release.set()
    done = _wait_until_idle(client, headers)
    assert done["running"] is False
    assert done["results"]["featured"]["status"] == "success"


def test_default_run_script_subprocess_success_and_error(tmp_path: Path):
    ok_script = tmp_path / "ok_train.py"
    ok_script.write_text('print("✓ Huấn luyện thành công")\n', encoding="utf-8")

    fail_script = tmp_path / "fail_train.py"
    fail_script.write_text(
        'import sys\nprint("❌ Lỗi dữ liệu", file=sys.stderr)\nsys.exit(1)\n',
        encoding="utf-8",
    )

    ok, err = _default_run_script(TrainTarget("ok", ok_script))
    assert ok is True
    assert err is None

    ok2, err2 = _default_run_script(TrainTarget("fail", fail_script))
    assert ok2 is False
    assert err2 is not None and "Lỗi dữ liệu" in err2


def test_all_five_training_scripts_exist():
    assert VALID_TRAIN_KEYS == ("featured", "similar", "bundles", "personalized", "search")
    for target in TRAIN_TARGETS:
        assert target.script.is_file(), f"Thiếu script {target.script}"
