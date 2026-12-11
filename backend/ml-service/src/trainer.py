"""Quản lý huấn luyện nền (background training) và tự động reload model ML."""

from __future__ import annotations

import logging
import os
import subprocess
import sys
import threading
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable

from src.config import ROOT_DIR
from src.data_sync import sync_db_to_csv
from src.model_store import store as default_store

logger = logging.getLogger(__name__)

SCRIPTS_DIR = ROOT_DIR / "scripts"
DEFAULT_TRAIN_TIMEOUT_SECONDS = 300
MAX_ERROR_CHARS = 500


@dataclass(frozen=True)
class TrainTarget:
    key: str
    script: Path


TRAIN_TARGETS: tuple[TrainTarget, ...] = (
    TrainTarget(key="featured", script=SCRIPTS_DIR / "train_featured.py"),
    TrainTarget(key="similar", script=SCRIPTS_DIR / "train_cosine.py"),
    TrainTarget(key="bundles", script=SCRIPTS_DIR / "train_fp_growth.py"),
    TrainTarget(key="personalized", script=SCRIPTS_DIR / "train_kmeans.py"),
    TrainTarget(key="search", script=SCRIPTS_DIR / "train_svm.py"),
)

VALID_TRAIN_KEYS: tuple[str, ...] = tuple(target.key for target in TRAIN_TARGETS)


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


def _build_command(target: TrainTarget) -> list[str]:
    """Tất cả script huấn luyện đọc 100% từ 5 file CSV đã đồng bộ qua data_sync."""
    return [sys.executable, str(target.script), "--source", "csv"]


def _default_run_script(target: TrainTarget) -> tuple[bool, str | None]:
    """Chạy script huấn luyện qua subprocess bằng đúng interpreter hiện tại."""
    if not target.script.is_file():
        return False, f"Không tìm thấy script huấn luyện: {target.script.name}"

    cmd = _build_command(target)
    env = {
        **os.environ,
        "PYTHONIOENCODING": "utf-8",
        "PYTHONUTF8": "1",
    }
    try:
        completed = subprocess.run(
            cmd,
            cwd=str(ROOT_DIR),
            env=env,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=DEFAULT_TRAIN_TIMEOUT_SECONDS,
            check=False,
        )
    except subprocess.TimeoutExpired:
        return False, f"Huấn luyện vượt quá thời gian cho phép ({DEFAULT_TRAIN_TIMEOUT_SECONDS}s)."
    except OSError as exc:
        return False, f"Không thể khởi chạy tiến trình huấn luyện: {exc}"

    if completed.returncode != 0:
        err_output = completed.stderr.strip() or completed.stdout.strip()
        if err_output:
            return False, _truncate_error(err_output)
        return False, f"Script huấn luyện thoát với mã lỗi {completed.returncode}."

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


class ModelTrainer:
    """Điều phối huấn luyện tuần tự trên luồng nền, an toàn luồng (thread-safe)."""

    def __init__(
        self,
        targets: tuple[TrainTarget, ...] = TRAIN_TARGETS,
        run_script: Callable[[TrainTarget], tuple[bool, str | None]] = _default_run_script,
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

    def start(self, key: str | None = None) -> dict[str, Any]:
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

            self._running = True
            self._current_key = selected[0].key if selected else None
            self._started_at = _utc_now_iso()
            self._finished_at = None
            self._results = {
                target.key: {
                    "status": "pending",
                    "error": None,
                    "finished_at": None,
                }
                for target in selected
            }
            snapshot = self._snapshot_locked()

            worker = threading.Thread(
                target=self._run_job,
                args=(selected,),
                name="ml-background-trainer",
                daemon=True,
            )
            self._thread = worker
            worker.start()

        return snapshot

    def _run_job(self, targets: list[TrainTarget]) -> None:
        try:
            try:
                self._sync_data()
            except Exception as exc:  # noqa: BLE001 - ghi log lỗi đồng bộ nhưng vẫn tiếp tục với CSV hiện có
                logger.warning("Đồng bộ dữ liệu sang CSV gặp lỗi (%s), tiếp tục huấn luyện từ CSV hiện có.", exc)

            for target in targets:
                with self._lock:
                    self._current_key = target.key
                    self._results[target.key]["status"] = "running"

                logger.info("Bắt đầu huấn luyện model '%s' (%s)", target.key, target.script.name)
                try:
                    ok, error = self._run_script(target)
                except Exception as exc:  # noqa: BLE001 - không làm sập luồng nền
                    logger.exception("Lỗi không mong đợi khi huấn luyện model '%s'", target.key)
                    ok, error = False, str(exc)

                if ok:
                    reload_ok, reload_error = self._reload_model(target.key)
                    if not reload_ok:
                        ok, error = False, reload_error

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
                    logger.warning("Huấn luyện model '%s' thất bại: %s", target.key, error)
        finally:
            with self._lock:
                self._running = False
                self._current_key = None
                self._finished_at = _utc_now_iso()


trainer = ModelTrainer()
