"""Quản lý huấn luyện nền (background training) và tự động reload model ML."""

from __future__ import annotations

import logging
import threading
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Callable

from src.services.data_sync import sync_db_to_csv
from src.services.model_store import store as default_store
from src.services.training import (
    train_bundles,
    train_featured,
    train_personalized,
    train_search,
    train_similar,
)

logger = logging.getLogger(__name__)

MAX_ERROR_CHARS = 500


@dataclass(frozen=True)
class TrainTarget:
    key: str
    label: str
    train_fn: Callable[[], dict[str, Any]]


TRAIN_TARGETS: tuple[TrainTarget, ...] = (
    TrainTarget(key="featured", label="featured", train_fn=train_featured),
    TrainTarget(key="similar", label="similar", train_fn=train_similar),
    TrainTarget(key="bundles", label="bundles", train_fn=train_bundles),
    TrainTarget(key="personalized", label="personalized", train_fn=train_personalized),
    TrainTarget(key="search", label="search", train_fn=train_search),
)

VALID_TRAIN_KEYS: tuple[str, ...] = tuple(target.key for target in TRAIN_TARGETS)
TRAIN_DATASETS = {
    "featured": ("featured",),
    "similar": ("products",),
    "bundles": ("bundles",),
    "personalized": ("products", "personalized"),
    "search": ("search",),
}


class TrainingAlreadyRunningError(RuntimeError):
    """Đang có một tiến trình huấn luyện khác chạy."""


class UnknownModelKeyError(ValueError):
    """Tên model không nằm trong danh sách hỗ trợ."""


def _utc_now_iso() -> str:
    return datetime.now(tz=timezone.utc).isoformat()


def _truncate_error(text: str, limit: int = MAX_ERROR_CHARS) -> str:
    cleaned = text.strip()
    if len(cleaned) <= limit:
        return cleaned
    return f"...{cleaned[-limit:]}"


def _default_run_target(target: TrainTarget) -> tuple[bool, str | None]:
    """Chạy hàm huấn luyện từ CSV trực tiếp trong tiến trình (in-process)."""
    try:
        target.train_fn()
    except Exception as exc:  # noqa: BLE001 - ghi nhận lỗi vào trạng thái job
        message = str(exc).strip() or exc.__class__.__name__
        return False, _truncate_error(message)
    return True, None


def _default_reload_model(key: str) -> tuple[bool, str | None]:
    """Reload model vào ModelStore sau khi train thành công."""
    try:
        models = default_store.reload(key)
    except Exception as exc:  # noqa: BLE001 - ghi nhận lỗi reload vào trạng thái job
        return False, f"Lỗi reload model '{key}': {exc}"

    entry = next((item for item in models if item.get("key") == key), None)
    if entry is None:
        return False, f"Không tìm thấy thông tin model '{key}' sau khi reload."
    if entry.get("error") or not entry.get("loaded"):
        return False, str(entry.get("error") or f"Reload model '{key}' không thành công.")
    return True, None


def _target_sync_error(summary: dict[str, Any], target: TrainTarget) -> str | None:
    use_db = summary.get("database_configured", False)
    errors = []
    for dataset in TRAIN_DATASETS.get(target.key, (target.key,)):
        result = summary.get(dataset, {})
        if error := result.get("error"):
            errors.append(f"{dataset}: {error}")
        elif use_db and (not result.get("synced") or result.get("source") != "db"):
            source = result.get("source", "thiếu kết quả đồng bộ")
            errors.append(f"{dataset}: {source}")
    return ", ".join(errors) or None


class ModelTrainer:
    """Điều phối huấn luyện tuần tự trên luồng nền, an toàn luồng (thread-safe)."""

    def __init__(
        self,
        targets: tuple[TrainTarget, ...] = TRAIN_TARGETS,
        run_script: Callable[[TrainTarget], tuple[bool, str | None]] = _default_run_target,
        reload_model: Callable[[str], tuple[bool, str | None]] = _default_reload_model,
        sync_data: Callable[[], dict[str, Any]] = sync_db_to_csv,
    ) -> None:
        self._targets = {target.key: target for target in targets}
        self._run_script = run_script
        self._reload_model = reload_model
        self._sync_data = sync_data
        self._lock = threading.Lock()
        self._running: bool = False
        self._current_key: str | None = None
        self._started_at: str | None = None
        self._finished_at: str | None = None
        self._results: dict[str, dict[str, Any]] = {}
        self._thread: threading.Thread | None = None

    @property
    def valid_keys(self) -> tuple[str, ...]:
        return tuple(self._targets.keys())

    def _snapshot_locked(self) -> dict[str, Any]:
        return {
            "running": self._running,
            "current_key": self._current_key,
            "started_at": self._started_at,
            "finished_at": self._finished_at,
            "results": {
                key: {
                    "status": item["status"],
                    "error": item["error"],
                    "finished_at": item["finished_at"],
                }
                for key, item in self._results.items()
            },
        }

    def status(self) -> dict[str, Any]:
        with self._lock:
            return self._snapshot_locked()

    def start(
        self, key: str | None = None, *, on_success: Callable[[], None] | None = None
    ) -> dict[str, Any]:
        """Khởi động job huấn luyện nền cho 1 model hoặc toàn bộ 5 model."""
        if key is not None:
            if key not in self._targets:
                valid = ", ".join(self._targets.keys())
                raise UnknownModelKeyError(f"Model '{key}' không hợp lệ. Các giá trị hỗ trợ: {valid}.")
            selected = [self._targets[key]]
        else:
            selected = list(self._targets.values())

        with self._lock:
            if self._running:
                raise TrainingAlreadyRunningError("Đang có tiến trình huấn luyện chạy. Vui lòng chờ hoàn tất.")

            started_at = _utc_now_iso()
            worker = threading.Thread(
                target=self._run_job,
                args=(selected, on_success),
                name="ml-background-trainer",
                daemon=True,
            )
            worker.start()
            self._thread = worker
            self._running = True
            self._current_key = selected[0].key if selected else None
            self._started_at = started_at
            self._finished_at = None
            self._results = {
                target.key: {
                    "status": "pending",
                    "error": None,
                    "finished_at": None,
                }
                for target in selected
            }
            return self._snapshot_locked()

    def _run_job(self, targets: list[TrainTarget], on_success: Callable[[], None] | None) -> None:
        try:
            try:
                summary = self._sync_data()
                sync_error = None
            except Exception as exc:  # noqa: BLE001 - ghi nhận lỗi đồng bộ vào trạng thái job
                summary = {}
                sync_error = str(exc).strip() or exc.__class__.__name__

            all_succeeded = bool(targets)
            for target in targets:
                try:
                    error = sync_error or _target_sync_error(summary, target)
                    with self._lock:
                        self._current_key = target.key
                        if not error:
                            self._results[target.key]["status"] = "running"

                    if error:
                        ok, error = False, f"Đồng bộ dữ liệu sang CSV thất bại: {_truncate_error(error)}"
                    else:
                        logger.info("Bắt đầu huấn luyện model '%s' (%s)", target.key, target.label)
                        ok, error = self._run_script(target)
                        if ok:
                            ok, error = self._reload_model(target.key)
                except Exception as exc:  # noqa: BLE001 - không làm sập luồng nền
                    logger.exception("Lỗi không mong đợi khi huấn luyện hoặc reload model '%s'", target.key)
                    ok, error = False, _truncate_error(str(exc).strip() or exc.__class__.__name__)

                finished_at = _utc_now_iso()
                with self._lock:
                    self._results[target.key] = {
                        "status": "success" if ok else "error",
                        "error": None if ok else error,
                        "finished_at": finished_at,
                    }

                if ok:
                    logger.info("Huấn luyện và reload thành công model '%s'", target.key)
                else:
                    all_succeeded = False
                    logger.warning("Huấn luyện model '%s' thất bại: %s", target.key, error)

            if all_succeeded and on_success is not None:
                try:
                    on_success()
                except Exception:  # noqa: BLE001 - các model đã được nạp, job vẫn phải kết thúc
                    logger.exception("Không lưu được kết quả Auto-learn.")
        finally:
            with self._lock:
                self._running = False
                self._current_key = None
                self._finished_at = _utc_now_iso()


trainer = ModelTrainer()
