"""Kiểm tra AutoLearn chỉ ghi nhận fingerprint của job đã train và reload thành công."""

from datetime import datetime, timedelta, timezone
from threading import Event, Thread
from unittest.mock import Mock

import pytest

from src.services.curation import CurationStore
from src.services.scheduler import AutoLearnScheduler
from src.services.trainer import ModelTrainer


def test_auto_learn_records_success_only_after_final_reload(tmp_path):
    store = CurationStore(tmp_path / "ml_curation.json")
    started_at = datetime(2026, 12, 29, 12, tzinfo=timezone.utc)
    current_time = [started_at]
    reloading_search = Event()
    release_reload = Event()

    def reload(key):
        if key == "search":
            reloading_search.set()
            assert release_reload.wait(timeout=5)
        return True, None

    trainer = ModelTrainer(
        run_script=lambda _: (True, None), reload_model=reload, sync_data=lambda: {}
    )
    scheduler = AutoLearnScheduler(
        store=store, model_trainer=trainer, fingerprint_fn=lambda: "fp", now_fn=lambda: current_time[0]
    )
    assert scheduler.check_once()
    try:
        assert reloading_search.wait(timeout=5)
        assert store.get_auto_learn()["last_checked_at"] == started_at.isoformat()
        assert store.get_auto_learn()["last_auto_trained_at"] is None
        assert store.get_last_fingerprint() is None
        assert not scheduler.check_once()
        current_time[0] += timedelta(minutes=2)
    finally:
        release_reload.set()
        trainer._thread.join(timeout=5)

    assert not trainer.status()["running"]
    assert store.get_auto_learn()["last_auto_trained_at"] == current_time[0].isoformat()
    assert store.get_last_fingerprint() == "fp"


@pytest.mark.parametrize("failure", ["sync", "train", "reload"])
def test_auto_learn_retries_same_fingerprint_after_error(tmp_path, failure):
    store = CurationStore(tmp_path / "ml_curation.json")
    now = datetime(2026, 12, 29, 12, tzinfo=timezone.utc)
    previous_success = (now - timedelta(hours=13)).isoformat()
    store.record_auto_learn_check(checked_at=previous_success, trained_at=previous_success, fingerprint="old")
    first_attempt = [True]

    def run(target):
        if failure == "train" and first_attempt[0] and target.key == "featured":
            return False, "Train failed"
        return True, None

    def reload(key):
        if failure == "reload" and first_attempt[0] and key == "featured":
            return False, "Reload failed"
        return True, None

    def sync():
        if failure == "sync" and first_attempt[0]:
            return {"database_configured": False, "featured": {"error": "Sync failed"}}
        return {}

    trainer = ModelTrainer(run_script=run, reload_model=reload, sync_data=sync)
    scheduler = AutoLearnScheduler(
        store=store, model_trainer=trainer, fingerprint_fn=lambda: "fp", now_fn=lambda: now
    )

    assert scheduler.check_once()
    trainer._thread.join(timeout=5)
    assert trainer.status()["results"]["featured"]["status"] == "error"
    assert trainer.status()["results"]["search"]["status"] == "success"
    assert store.get_last_fingerprint() == "old"
    assert store.get_auto_learn()["last_auto_trained_at"] == previous_success

    first_attempt[0] = False
    assert scheduler.check_once()
    trainer._thread.join(timeout=5)
    assert trainer.status()["results"]["featured"]["status"] == "success"
    assert store.get_last_fingerprint() == "fp"
    assert store.get_auto_learn()["last_auto_trained_at"] == now.isoformat()


def test_auto_learn_waits_for_fingerprint_after_db_error(tmp_path):
    store = CurationStore(tmp_path / "ml_curation.json")
    trainer = ModelTrainer(
        run_script=lambda _: (True, None), reload_model=lambda _: (True, None), sync_data=lambda: {}
    )
    fingerprint = Mock(side_effect=[RuntimeError("DB temporarily unavailable"), "fp"])
    scheduler = AutoLearnScheduler(store=store, model_trainer=trainer, fingerprint_fn=fingerprint)

    assert not scheduler.check_once()
    assert store.get_auto_learn()["last_checked_at"] is not None
    assert store.get_last_fingerprint() is None
    assert trainer.status()["started_at"] is None

    assert scheduler.check_once()
    trainer._thread.join(timeout=5)
    assert store.get_last_fingerprint() == "fp"


def test_auto_learn_retries_when_worker_cannot_start(tmp_path, monkeypatch):
    store = CurationStore(tmp_path / "ml_curation.json")
    trainer = ModelTrainer(
        run_script=lambda _: (True, None), reload_model=lambda _: (True, None), sync_data=lambda: {}
    )
    scheduler = AutoLearnScheduler(store=store, model_trainer=trainer, fingerprint_fn=lambda: "fp")
    with monkeypatch.context() as patch:
        patch.setattr(Thread, "start", Mock(side_effect=RuntimeError("Cannot start training thread")))
        assert not scheduler.check_once()

    assert not trainer.status()["running"]
    assert scheduler.check_once()
    trainer._thread.join(timeout=5)
    assert store.get_last_fingerprint() == "fp"
