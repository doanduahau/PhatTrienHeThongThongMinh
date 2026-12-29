from contextlib import contextmanager
from pathlib import Path

import pandas as pd
import pytest

from src.algorithms.fp_growth.model import FPGrowthRecommender
from src.db import config as db_config
from src.db import repository
from src.services import data_sync
from src.services.curation import CurationStore
from src.services.training import train_bundles


@pytest.fixture
def configured_database(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://fake")
    monkeypatch.setattr(repository, "fetch_featured_products_df", pd.DataFrame)
    monkeypatch.setattr(repository, "fetch_master_products_df", pd.DataFrame)
    monkeypatch.setattr(data_sync, "_fetch_search_samples_df", pd.DataFrame)
    monkeypatch.setattr(data_sync, "_fetch_clean_order_items_df", lambda: pd.DataFrame(columns=["order_id", "product_id"]))
    monkeypatch.setattr(
        data_sync,
        "_fetch_clean_user_interactions_df",
        lambda: pd.DataFrame(columns=["user_id", "product_id", "interaction_type", "weight"]),
    )


@pytest.mark.parametrize("use_db", [False, True])
def test_deleting_last_bundle_sample_trains_an_empty_rules_model(monkeypatch, request, tmp_path: Path, use_db):
    if use_db:
        request.getfixturevalue("configured_database")
    else:
        monkeypatch.delenv("DATABASE_URL", raising=False)
    store = CurationStore(tmp_path / "ml_curation.json")
    sample = store.add_bundle_sample("1", ["2"])
    csv_path = tmp_path / data_sync.FP_GROWTH_CSV

    data_sync.sync_db_to_csv(data_dir=tmp_path, store=store)
    previous = pd.read_csv(csv_path)
    assert previous["product_id"].tolist() == [1, 2]
    if use_db:
        stale_orders = pd.DataFrame({"order_id": ["42", "42"], "product_id": ["1", "2"]})
        pd.concat([previous, stale_orders]).to_csv(csv_path, index=False)

    store.delete_bundle_sample(sample["id"])
    result = data_sync.sync_db_to_csv(data_dir=tmp_path, store=store)
    assert result["database_configured"] is use_db
    assert result["bundles"] == {"synced": True, "source": "db" if use_db else "csv", "rows": 0}
    assert csv_path.read_text(encoding="utf-8") == "order_id,product_id\n"

    models_dir = tmp_path / "models"
    assert train_bundles(data_dir=tmp_path, models_dir=models_dir)["rules"] == 0
    assert FPGrowthRecommender.load(models_dir / "rules_model.joblib").rules == []


@pytest.mark.parametrize("use_db", [False, True])
def test_featured_rejects_one_label_before_overwriting_csv(monkeypatch, request, tmp_path: Path, use_db):
    if use_db:
        request.getfixturevalue("configured_database")
    else:
        monkeypatch.delenv("DATABASE_URL", raising=False)
    csv_path = tmp_path / data_sync.FEATURED_CSV
    products = pd.DataFrame({
        "product_id": [1, 2],
        "rating": [4.8, 3.2],
        "rating_count": [8, 1],
        "positive_ratio": [0.9, 0.3],
        "sold_count": [10, 1],
    })
    products.assign(featured_label=[1, 0]).to_csv(csv_path, index=False)
    before = csv_path.read_bytes()
    monkeypatch.setattr(repository, "fetch_featured_products_df", lambda: products)
    store = CurationStore(tmp_path / "ml_curation.json")
    store.update_featured_rules(overrides={"1": False})

    result = data_sync.sync_db_to_csv(data_dir=tmp_path, store=store)

    assert result["featured"]["source"] == ("db" if use_db else "csv")
    assert result["featured"]["synced"] is False
    assert "Cần đủ nhãn" in result["featured"]["error"]
    assert csv_path.read_bytes() == before


def test_failed_db_read_reports_error_and_leaves_existing_csv(configured_database, monkeypatch, tmp_path: Path):
    def fail_order_items_read():
        raise ConnectionError("DB unavailable")

    monkeypatch.setattr(data_sync, "_fetch_clean_order_items_df", fail_order_items_read)
    csv_path = tmp_path / data_sync.FP_GROWTH_CSV
    before = b"order_id,product_id\n1,2\n"
    csv_path.write_bytes(before)

    result = data_sync.sync_db_to_csv(data_dir=tmp_path, store=CurationStore(tmp_path / "ml_curation.json"))

    assert result["bundles"] == {"synced": False, "source": "db", "rows": 0, "error": "DB unavailable"}
    assert csv_path.read_bytes() == before
    assert result["personalized"] == {"synced": True, "source": "db", "rows": 0}


def test_fingerprint_includes_ordered_row_contents(monkeypatch, tmp_path: Path):
    monkeypatch.setenv("DATABASE_URL", "postgresql://fake")
    store = CurationStore(tmp_path / "ml_curation.json")
    digest_by_table = {}
    expected = {
        "products": "to_jsonb(r)",
        "mice": "to_jsonb(r)",
        "keyboards": "to_jsonb(r)",
        "headphones": "to_jsonb(r)",
        "mousepads": "to_jsonb(r)",
        "setups": "to_jsonb(r)",
        "ratings": "r.product_id, r.score",
        "product_views": "r.user_id, r.product_id, r.view_count",
        "orders": "r.id, r.status",
        "order_items": "r.order_id, r.product_id, r.quantity",
        "public.search_samples": "r.id, r.text, r.intent",
    }

    class FingerprintCursor:
        def execute(self, sql, params=()):
            if not params:
                assert "to_regclass('public.search_samples')" in sql
                return
            queries = dict(zip(params, sql.split("\nUNION ALL\n"), strict=True))
            for table, fields in expected.items():
                assert fields in queries[table]
                assert f"FROM {table} r" in queries[table]
                assert "ORDER BY r.id" in queries[table]

        def fetchone(self):
            return "search_samples", None

        def fetchall(self):
            return digest_by_table.items()

    @contextmanager
    def get_cursor(commit):
        assert commit is False
        yield FingerprintCursor()

    monkeypatch.setattr(db_config, "get_cursor", get_cursor)
    digest_by_table.update(dict.fromkeys(expected, "before"))
    before = data_sync.compute_data_fingerprint(store)
    for table in expected:
        digest_by_table[table] = "after"
        assert data_sync.compute_data_fingerprint(store) != before
        digest_by_table[table] = "before"
    assert data_sync.compute_data_fingerprint(store) == before


def test_fingerprint_raises_when_configured_db_cannot_be_read(monkeypatch, tmp_path: Path):
    def fail_read(commit):
        raise ConnectionError("DB unavailable")

    monkeypatch.setattr(db_config, "get_cursor", fail_read)
    store = CurationStore(tmp_path / "ml_curation.json")
    monkeypatch.setenv("DATABASE_URL", "postgresql://fake")
    with pytest.raises(RuntimeError, match="DB unavailable"):
        data_sync.compute_data_fingerprint(store)

    monkeypatch.delenv("DATABASE_URL")
    assert data_sync.compute_data_fingerprint(store)
