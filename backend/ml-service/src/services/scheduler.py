"""Bộ lập lịch nền tự động kiểm tra và huấn luyện lại model theo chu kỳ auto_learn."""

from __future__ import annotations

import logging
import threading
from datetime import datetime, timezone
from typing import Callable

from src.services.curation import CurationStore, curation_store
from src.services.data_sync import compute_data_fingerprint
from src.services.trainer import ModelTrainer, TrainingAlreadyRunningError, trainer as default_trainer

logger = logging.getLogger(__name__)

DEFAULT_POLL_SECONDS = 60.0


def _utc_now() -> datetime:
    return datetime.now(tz=timezone.utc)


def _parse_iso(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        dt = datetime.fromisoformat(value)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except ValueError:
        return None


class AutoLearnScheduler:
    """Luồng nền nhẹ kiểm tra auto_learn và tự gọi trainer.start() khi dữ liệu thay đổi."""

    def __init__(
        self,
        *,
        store: CurationStore = curation_store,
        model_trainer: ModelTrainer = default_trainer,
        fingerprint_fn: Callable[[], str] | None = None,
        poll_seconds: float = DEFAULT_POLL_SECONDS,
        now_fn: Callable[[], datetime] = _utc_now,
    ) -> None:
        self._store = store
        self._trainer = model_trainer
        self._fingerprint_fn = fingerprint_fn or (lambda: compute_data_fingerprint(store))
        self._poll_seconds = max(1.0, float(poll_seconds))
        self._now_fn = now_fn
        self._stop_event = threading.Event()
        self._thread: threading.Thread | None = None

    def check_once(self) -> bool:
        """Kiểm tra một lần: trả True nếu đã kích hoạt huấn luyện tự động."""
        if self._trainer.status().get("running"):
            return False

        cfg = self._store.get_auto_learn()
        if not cfg.get("enabled", True):
            return False

        now = self._now_fn()
        now_iso = now.isoformat()
        interval_hours = max(1, int(cfg.get("interval_hours", 12)))
        last_trained = _parse_iso(cfg.get("last_auto_trained_at"))

        if last_trained is not None:
            elapsed_seconds = (now - last_trained).total_seconds()
            if elapsed_seconds < interval_hours * 3600:
                return False

        self._store.record_auto_learn_check(checked_at=now_iso)
        try:
            fingerprint = self._fingerprint_fn()
        except Exception as exc:  # noqa: BLE001 - thử lại ở nhịp kiểm tra kế tiếp
            logger.warning("Không xác định được thay đổi dữ liệu cho Auto-learn: %s", exc)
            return False

        if fingerprint == self._store.get_last_fingerprint():
            return False

        def record_success() -> None:
            self._store.record_auto_learn_check(
                checked_at=now_iso,
                trained_at=self._now_fn().isoformat(),
                fingerprint=fingerprint,
            )

        try:
            self._trainer.start(on_success=record_success)
        except TrainingAlreadyRunningError:
            return False
        except Exception as exc:  # noqa: BLE001
            logger.warning("Auto-learn không thể khởi động huấn luyện: %s", exc)
            return False

        logger.info("Auto-learn đã tự động kích hoạt huấn luyện toàn bộ model.")
        return True

    def _loop(self) -> None:
        # Chờ một nhịp poll ngắn sau khi service khởi động rồi mới kiểm tra lần đầu.
        while not self._stop_event.wait(timeout=self._poll_seconds):
            try:
                self.check_once()
            except Exception:  # noqa: BLE001
                logger.exception("Lỗi trong vòng lặp auto-learn scheduler.")

    def start(self) -> None:
        if self._thread is not None and self._thread.is_alive():
            return
        self._stop_event.clear()
        self._thread = threading.Thread(
            target=self._loop,
            name="ml-auto-learn-scheduler",
            daemon=True,
        )
        self._thread.start()
        logger.info("Đã khởi động auto-learn scheduler (poll=%ss).", self._poll_seconds)

    def stop(self) -> None:
        self._stop_event.set()
        if self._thread is not None and self._thread.is_alive():
            self._thread.join(timeout=2.0)
        self._thread = None


auto_learn_scheduler = AutoLearnScheduler()
