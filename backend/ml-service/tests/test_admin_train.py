"""Kiểm tra background training và auto-reload qua /admin/train."""

from __future__ import annotations

import threading
import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from src.core.config import settings
from src.services.data_sync import (
    FEATURED_CSV,
    FP_GROWTH_CSV,
    KMEANS_CSV,
    PRODUCTS_DIR,
    SEARCH_CSV,
)
from src.main import app
from src.routers import admin
from src.services.trainer import (
    TRAIN_TARGETS,
    VALID_TRAIN_KEYS,
    ModelTrainer,
    TrainTarget,
    _default_run_target,
)
from src.services.training import (
    train_bundles,
    train_featured,
    train_personalized,
    train_search,
    train_similar,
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


@pytest.mark.parametrize(
    ("sync_summary", "error_detail"),
    [
        (RuntimeError("DB export failed"), "DB export failed"),
        ({"database_configured": True, "products": {"synced": False, "source": "csv_fallback"}}, "csv_fallback"),
        ({"database_configured": False, "products": {"synced": False, "error": "invalid CSV"}}, "invalid CSV"),
    ],
)
def test_train_reports_sync_failure_before_training(monkeypatch, sync_summary, error_detail):
    monkeypatch.setattr(settings, "internal_token", "test-token")
    trained = []
    reloaded = []

    def sync():
        if isinstance(sync_summary, Exception):
            raise sync_summary
        return sync_summary

    def run(target):
        trained.append(target.key)
        return True, None

    def reload(key):
        reloaded.append(key)
        return True, None

    fake_trainer = ModelTrainer(run_script=run, reload_model=reload, sync_data=sync)
    monkeypatch.setattr(admin, "trainer", fake_trainer)
    headers = {"X-Internal-Token": "test-token"}
    client = TestClient(app)
    assert client.post("/admin/train", json={"key": "similar"}, headers=headers).status_code == 202

    result = _wait_until_idle(client, headers)["results"]["similar"]
    assert result["status"] == "error"
    assert error_detail in result["error"]
    assert result["finished_at"] is not None
    assert trained == reloaded == []


@pytest.mark.parametrize("use_db", [False, True])
def test_train_validates_only_datasets_required_by_selected_target(monkeypatch, use_db):
    monkeypatch.setattr(settings, "internal_token", "test-token")
    fake_trainer = ModelTrainer(
        run_script=lambda _: (True, None),
        reload_model=lambda _: (True, None),
        sync_data=lambda: {
            "database_configured": use_db,
            "products": {"synced": use_db, "source": "db" if use_db else "csv", "rows": 2},
            "search": {"synced": False, "error": "search export failed"},
        },
    )
    monkeypatch.setattr(admin, "trainer", fake_trainer)
    headers = {"X-Internal-Token": "test-token"}
    client = TestClient(app)
    assert client.post("/admin/train", json={"key": "similar"}, headers=headers).status_code == 202

    result = _wait_until_idle(client, headers)["results"]["similar"]
    assert result["status"] == "success"


@pytest.mark.parametrize(
    ("failed_dataset", "failed_targets"),
    [("featured", {"featured"}), ("products", {"similar", "personalized"})],
)
def test_train_all_skips_only_targets_with_failed_sync(monkeypatch, failed_dataset, failed_targets):
    monkeypatch.setattr(settings, "internal_token", "test-token")
    summary = {
        dataset: {"synced": True, "source": "db", "rows": 10}
        for dataset in ("featured", "products", "bundles", "personalized", "search")
    }
    summary["database_configured"] = True
    summary[failed_dataset] = {"synced": False, "source": "db", "error": "DB source failed"}
    trained, reloaded = [], []

    def run(target):
        trained.append(target.key)
        return True, None

    def reload(key):
        reloaded.append(key)
        return True, None

    fake_trainer = ModelTrainer(run_script=run, reload_model=reload, sync_data=lambda: summary)
    monkeypatch.setattr(admin, "trainer", fake_trainer)
    headers = {"X-Internal-Token": "test-token"}
    client = TestClient(app)
    assert client.post("/admin/train", headers=headers).status_code == 202

    results = _wait_until_idle(client, headers)["results"]
    assert {key for key, result in results.items() if result["status"] == "error"} == failed_targets
    assert all("DB source failed" in results[key]["error"] for key in failed_targets)
    assert trained == reloaded == [key for key in VALID_TRAIN_KEYS if key not in failed_targets]


def test_default_run_target_in_process_success_and_error():
    ok, err = _default_run_target(TrainTarget("ok", "ok", lambda: {"status": "ok"}))
    assert ok is True
    assert err is None

    def failing_train() -> dict:
        raise RuntimeError("Lỗi dữ liệu huấn luyện")

    ok2, err2 = _default_run_target(TrainTarget("fail", "fail", failing_train))
    assert ok2 is False
    assert err2 is not None and "Lỗi dữ liệu huấn luyện" in err2


def test_all_five_training_targets_are_callable_and_train_from_csv(tmp_path: Path):
    import pandas as pd

    assert VALID_TRAIN_KEYS == ("featured", "similar", "bundles", "personalized", "search")
    assert all(callable(target.train_fn) for target in TRAIN_TARGETS)

    data_dir = tmp_path / "data"
    models_dir = tmp_path / "models"
    data_dir.mkdir()

    pd.DataFrame(
        [
            {"product_id": str(i), "rating": 4.8 if i >= 5 else 3.2, "rating_count": 10 if i >= 5 else 1,
             "positive_ratio": 0.9 if i >= 5 else 0.4, "sold_count": 10 if i >= 5 else 0,
             "featured_label": 1 if i >= 5 else 0}
            for i in range(12)
        ]
    ).to_csv(data_dir / FEATURED_CSV, index=False)

    products_df = pd.DataFrame(
        [
            {"product_id": "1", "name": "Mouse A", "category": "Chuột", "brand": "Logitech", "price": 1000, "sensor": "HERO 25K", "connectivity": "Wireless"},
            {"product_id": "2", "name": "Mouse B", "category": "Chuột", "brand": "Razer", "price": 1200, "sensor": "Focus Pro", "connectivity": "Wireless"},
            {"product_id": "3", "name": "Keyboard C", "category": "Bàn phím", "brand": "Keychron", "price": 2000, "layout": "75%", "has_hotswap": True},
        ]
    )
    products_dir = data_dir / PRODUCTS_DIR
    products_dir.mkdir(parents=True, exist_ok=True)
    products_df[products_df["category"] == "Chuột"].to_csv(
        products_dir / "Chuot.csv", index=False
    )
    products_df[products_df["category"] == "Bàn phím"].to_csv(
        products_dir / "BanPhim.csv", index=False
    )

    pd.DataFrame(
        [
            {"order_id": "1", "product_id": "1"},
            {"order_id": "1", "product_id": "2"},
            {"order_id": "2", "product_id": "1"},
            {"order_id": "2", "product_id": "2"},
        ]
    ).to_csv(data_dir / FP_GROWTH_CSV, index=False)

    pd.DataFrame(
        [{"user_id": "1", "product_id": "1", "interaction_type": "view", "weight": 2.0}]
    ).to_csv(data_dir / KMEANS_CSV, index=False)

    pd.DataFrame(
        [
            {"text": "chuột gaming không dây", "intent": "tim_kiem_san_pham"},
            {"text": "bàn phím cơ giá rẻ", "intent": "tim_kiem_san_pham"},
            {"text": "thời tiết hôm nay", "intent": "ngoai_pham_vi"},
            {"text": "kể chuyện cười", "intent": "ngoai_pham_vi"},
        ]
    ).to_csv(data_dir / SEARCH_CSV, index=False)

    expected_files = [
        (train_featured, "featured_model.joblib"),
        (train_similar, "similar_model.joblib"),
        (train_bundles, "rules_model.joblib"),
        (train_personalized, "personalized_model.joblib"),
        (train_search, "intent_model.joblib"),
    ]
    for fn, filename in expected_files:
        metrics = fn(data_dir=data_dir, models_dir=models_dir)
        assert isinstance(metrics, dict)
        if fn is train_featured:
            assert metrics["label_policy"] == "featured_label supplied in CSV"
        elif fn is train_similar:
            assert metrics["files"] == 2
            assert metrics["categories"] == 2
            assert metrics["products"] == 3
        elif fn is train_personalized:
            assert metrics["product_files"] == 2
            assert metrics["categories"] == 2
            assert metrics["products"] == 3
        assert (models_dir / filename).is_file()
        assert (models_dir / filename).with_suffix(".manifest.json").is_file()


def test_training_requires_products_dir_without_root_csv_fallback(tmp_path: Path):
    import pandas as pd

    data_dir = tmp_path / "data"
    models_dir = tmp_path / "models"
    data_dir.mkdir()

    pd.DataFrame(
        [{"product_id": "1", "name": "Mouse A", "category": "Chuột", "brand": "Logitech", "price": 1000}]
    ).to_csv(data_dir / "root_products.csv", index=False)
    pd.DataFrame(
        [{"user_id": "1", "product_id": "1", "interaction_type": "view", "weight": 2.0}]
    ).to_csv(data_dir / KMEANS_CSV, index=False)

    with pytest.raises(FileNotFoundError):
        train_similar(data_dir=data_dir, models_dir=models_dir)
    with pytest.raises(FileNotFoundError):
        train_personalized(data_dir=data_dir, models_dir=models_dir)

    (data_dir / PRODUCTS_DIR).mkdir()
    with pytest.raises(FileNotFoundError):
        train_similar(data_dir=data_dir, models_dir=models_dir)
    with pytest.raises(FileNotFoundError):
        train_personalized(data_dir=data_dir, models_dir=models_dir)
