"""Kiểm tra xóa endpoint kỹ thuật, curation API, DB->CSV sync, tags và auto-learn scheduler."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path

import pandas as pd
from fastapi.testclient import TestClient

from src.algorithms.cosine_kmeans.model import PersonalizedRecommender
from src.algorithms.knn.model import SimilarProductsRecommender
from src.config import settings
from src.curation import CurationStore
from src.data_sync import (
    FEATURED_CSV,
    FP_GROWTH_CSV,
    SVM_CSV,
    sync_db_to_csv,
)
from src.main import app
from src.routers import admin
from src.scheduler import AutoLearnScheduler
from src.trainer import ModelTrainer


def test_technical_admin_endpoints_removed(monkeypatch):
    monkeypatch.setattr(settings, "internal_token", "test-token")
    headers = {"X-Internal-Token": "test-token"}
    client = TestClient(app)

    assert client.get("/admin/datasets", headers=headers).status_code == 404
    assert client.get("/admin/models", headers=headers).status_code == 404
    assert client.post("/admin/reload", headers=headers).status_code == 404


def test_admin_status_auto_learn_and_curation_crud(monkeypatch, tmp_path: Path):
    monkeypatch.setattr(settings, "internal_token", "test-token")
    store = CurationStore(tmp_path / "ml_curation.json")
    monkeypatch.setattr(admin, "curation_store", store)
    fake_trainer = ModelTrainer(
        run_script=lambda _t: (True, None),
        reload_model=lambda _k: (True, None),
        sync_data=lambda: {},
    )
    monkeypatch.setattr(admin, "trainer", fake_trainer)

    headers = {"X-Internal-Token": "test-token"}
    client = TestClient(app)

    # /admin/status
    st = client.get("/admin/status", headers=headers)
    assert st.status_code == 200
    st_json = st.json()
    assert st_json["online"] is True
    assert "auto_learn" in st_json and "training" in st_json
    assert "serviceUrl" not in st_json and "models" not in st_json

    # /admin/auto-learn GET & PATCH
    al = client.get("/admin/auto-learn", headers=headers).json()
    assert al["enabled"] is True
    assert al["interval_hours"] == 12

    al_updated = client.patch(
        "/admin/auto-learn",
        json={"enabled": False, "interval_hours": 24},
        headers=headers,
    )
    assert al_updated.status_code == 200
    assert al_updated.json()["enabled"] is False
    assert al_updated.json()["interval_hours"] == 24

    # /admin/curation/featured-rules PATCH
    fr = client.patch(
        "/admin/curation/featured-rules",
        json={"min_rating": 4.5, "min_sold_count": 5, "overrides": {"10": True, "11": False}},
        headers=headers,
    )
    assert fr.status_code == 200
    assert fr.json() == {"min_rating": 4.5, "min_sold_count": 5, "overrides": {"10": True, "11": False}}

    # /admin/curation/bundle-samples POST & DELETE
    bs = client.post(
        "/admin/curation/bundle-samples",
        json={"main_product_id": 1, "companion_product_ids": [2, 3, 1]},
        headers=headers,
    )
    assert bs.status_code == 201
    bs_data = bs.json()
    assert bs_data["main_product_id"] == "1"
    assert bs_data["companion_product_ids"] == ["2", "3"]
    assert client.delete(f"/admin/curation/bundle-samples/{bs_data['id']}", headers=headers).status_code == 200
    assert client.delete(f"/admin/curation/bundle-samples/{bs_data['id']}", headers=headers).status_code == 404

    # search-samples & keyword-tags are managed in PostgreSQL by business-service (not ml-service)
    assert client.post(
        "/admin/curation/search-samples",
        json={"text": "bàn phím cơ", "intent": "tim_kiem_san_pham"},
        headers=headers,
    ).status_code == 404
    assert client.post(
        "/admin/curation/keyword-tags",
        json={"keyword": "văn phòng", "tag_slug": "van-phong"},
        headers=headers,
    ).status_code == 404

    cur = client.get("/admin/curation", headers=headers).json()
    assert set(cur.keys()) == {"featured_rules", "bundle_samples"}


def test_sync_db_to_csv_merges_curation_cleanly(monkeypatch, tmp_path: Path):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    store = CurationStore(tmp_path / "ml_curation.json")

    # Seed base CSVs
    pd.DataFrame(
        [
            {"product_id": "1", "rating": 4.6, "rating_count": 5, "positive_ratio": 0.9, "sold_count": 10},
            {"product_id": "2", "rating": 3.5, "rating_count": 1, "positive_ratio": 0.5, "sold_count": 0},
            {"product_id": "3", "rating": 4.8, "rating_count": 10, "positive_ratio": 1.0, "sold_count": 20},
        ]
    ).to_csv(tmp_path / FEATURED_CSV, index=False)

    pd.DataFrame(
        [{"order_id": "100", "product_id": "1"}, {"order_id": "100", "product_id": "2"}]
    ).to_csv(tmp_path / FP_GROWTH_CSV, index=False)

    pd.DataFrame(
        [{"text": "chuột không dây", "intent": "tim_kiem_san_pham"}]
    ).to_csv(tmp_path / SVM_CSV, index=False)

    store.update_featured_rules(min_rating=4.5, min_sold_count=5, overrides={"2": True, "3": False})
    sample = store.add_bundle_sample("1", ["3"])

    sync_db_to_csv(data_dir=tmp_path, store=store)

    featured_df = pd.read_csv(tmp_path / FEATURED_CSV)
    labels = dict(zip(featured_df["product_id"].astype(str), featured_df["featured_label"].astype(int)))
    assert labels == {"1": 1, "2": 1, "3": 0}

    fp_df = pd.read_csv(tmp_path / FP_GROWTH_CSV)
    assert any(str(oid).startswith(f"curation_{sample['id']}") for oid in fp_df["order_id"])

    # Deleting curation sample removes it cleanly on next sync
    store.delete_bundle_sample(sample["id"])
    sync_db_to_csv(data_dir=tmp_path, store=store)

    fp_df2 = pd.read_csv(tmp_path / FP_GROWTH_CSV)
    assert not any(str(oid).startswith("curation_") for oid in fp_df2["order_id"])


def test_models_use_tags_and_same_category_only_from_csv():
    products_df = pd.DataFrame(
        [
            {"product_id": "1", "category": "Chuột", "brand": "Logitech", "price": 1000, "tags": "fps,sieu-nhe"},
            {"product_id": "2", "category": "Bàn phím", "brand": "Logitech", "price": 1000, "tags": "fps,sieu-nhe"},
            {"product_id": "3", "category": "Chuột", "brand": "Razer", "price": 1200, "tags": "van-phong"},
        ]
    )
    sim = SimilarProductsRecommender().fit(products_df)
    assert "fps" in sim._build_content_text(products_df.iloc[0])

    recs_same = sim.recommend("1", top_n=5, same_category_only=True)
    assert [r["product_id"] for r in recs_same] == ["3"]

    inter_df = pd.DataFrame([{"user_id": "u1", "product_id": "1", "interaction_type": "view", "weight": 3.0}])
    pers = PersonalizedRecommender(n_clusters=1).fit(products_df, inter_df)
    assert "sieu-nhe" in pers.products_df.iloc[0]["tags"]
    assert "sieu-nhe" in pers._build_item_text(pers.products_df.iloc[0])


def test_sync_search_csv_reads_from_db_when_available(monkeypatch, tmp_path: Path):
    monkeypatch.setenv("DATABASE_URL", "postgresql://fake")
    monkeypatch.setattr(
        "src.data_sync._fetch_search_samples_df",
        lambda: pd.DataFrame(
            [
                {"text": "chuột gaming siêu nhẹ", "intent": "tim_kiem_san_pham"},
                {"text": "thời tiết hôm nay", "intent": "ngoai_pham_vi"},
            ]
        ),
    )
    from src.data_sync import _sync_search_csv

    result = _sync_search_csv(tmp_path, use_db=True)
    assert result == {"synced": True, "source": "db", "rows": 2}
    df = pd.read_csv(tmp_path / SVM_CSV)
    assert list(df["text"]) == ["chuột gaming siêu nhẹ", "thời tiết hôm nay"]


def test_auto_learn_scheduler_check_once(tmp_path: Path):
    store = CurationStore(tmp_path / "ml_curation.json")
    started_calls: list[str | None] = []

    class DummyTrainer:
        def status(self):
            return {"running": False}

        def start(self, key=None):
            started_calls.append(key)
            return {"running": True}

    current_time = [datetime(2026, 12, 11, 10, 0, 0, tzinfo=timezone.utc)]
    current_fp = ["fp-1"]

    scheduler = AutoLearnScheduler(
        store=store,
        model_trainer=DummyTrainer(),  # type: ignore[arg-type]
        fingerprint_fn=lambda: current_fp[0],
        now_fn=lambda: current_time[0],
    )

    # First run: triggers training
    assert scheduler.check_once() is True
    assert len(started_calls) == 1

    # 1 hour later (< 12h): skips
    current_time[0] += timedelta(hours=1)
    current_fp[0] = "fp-2"
    assert scheduler.check_once() is False
    assert len(started_calls) == 1

    # 12 hours later, fingerprint unchanged from fp-1: skips
    current_time[0] += timedelta(hours=12)
    current_fp[0] = "fp-1"
    assert scheduler.check_once() is False
    assert len(started_calls) == 1

    # Fingerprint changed after interval elapsed: triggers
    current_fp[0] = "fp-3"
    assert scheduler.check_once() is True
    assert len(started_calls) == 2

    # Disabled: never triggers
    store.update_auto_learn(enabled=False)
    current_time[0] += timedelta(hours=24)
    current_fp[0] = "fp-4"
    assert scheduler.check_once() is False
    assert len(started_calls) == 2
