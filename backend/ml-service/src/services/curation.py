"""Lưu trữ cấu hình tự động học và dữ liệu huấn luyện do admin biên tập (data/ml_curation.json)."""

from __future__ import annotations

import copy
import json
import os
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from src.core.config import DATA_DIR

CURATION_FILE = DATA_DIR / "ml_curation.json"


def _utc_now_iso() -> str:
    return datetime.now(tz=timezone.utc).isoformat()


def _default_data() -> dict[str, Any]:
    return {
        "auto_learn": {
            "enabled": True,
            "interval_hours": 12,
            "last_checked_at": None,
            "last_auto_trained_at": None,
        },
        "featured_rules": {
            "min_rating": 4.2,
            "min_sold_count": 3,
            "overrides": {},
        },
        "bundle_samples": [],
        "_last_fingerprint": None,
    }


def _normalize(raw: dict[str, Any] | None) -> dict[str, Any]:
    base = _default_data()
    if not isinstance(raw, dict):
        return base

    auto_raw = raw.get("auto_learn")
    if isinstance(auto_raw, dict):
        base["auto_learn"]["enabled"] = bool(auto_raw.get("enabled", True))
        interval = auto_raw.get("interval_hours", 12)
        try:
            interval_int = int(interval)
        except (TypeError, ValueError):
            interval_int = 12
        base["auto_learn"]["interval_hours"] = max(1, min(168, interval_int))
        base["auto_learn"]["last_checked_at"] = auto_raw.get("last_checked_at")
        base["auto_learn"]["last_auto_trained_at"] = auto_raw.get("last_auto_trained_at")

    rules_raw = raw.get("featured_rules")
    if isinstance(rules_raw, dict):
        try:
            min_rating = float(rules_raw.get("min_rating", 4.2))
        except (TypeError, ValueError):
            min_rating = 4.2
        try:
            min_sold = int(rules_raw.get("min_sold_count", 3))
        except (TypeError, ValueError):
            min_sold = 3
        overrides_raw = rules_raw.get("overrides")
        overrides: dict[str, bool] = {}
        if isinstance(overrides_raw, dict):
            for k, v in overrides_raw.items():
                if v is not None:
                    overrides[str(k).strip()] = bool(v)
        base["featured_rules"] = {
            "min_rating": max(0.0, min(5.0, round(min_rating, 2))),
            "min_sold_count": max(0, min_sold),
            "overrides": overrides,
        }

    if isinstance(raw.get("bundle_samples"), list):
        base["bundle_samples"] = [item for item in raw["bundle_samples"] if isinstance(item, dict)]

    fp = raw.get("_last_fingerprint")
    base["_last_fingerprint"] = str(fp) if fp else None
    return base


class CurationStore:
    """Store thread-safe đọc/ghi JSON cho auto_learn, featured_rules và bundle_samples."""

    def __init__(self, path: Path | None = None) -> None:
        self._path = path
        self._lock = threading.RLock()

    @property
    def path(self) -> Path:
        return self._path or CURATION_FILE

    def _read_locked(self) -> dict[str, Any]:
        target = self.path
        if not target.exists():
            data = _default_data()
            self._write_locked(data)
            return data
        try:
            raw = json.loads(target.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            raw = None
        return _normalize(raw)

    def _write_locked(self, data: dict[str, Any]) -> None:
        target = self.path
        target.parent.mkdir(parents=True, exist_ok=True)
        tmp = target.with_name(f".{target.name}.{os.getpid()}.tmp")
        tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        os.replace(tmp, target)

    def get_all(self) -> dict[str, Any]:
        with self._lock:
            return copy.deepcopy(self._read_locked())

    def get_auto_learn(self) -> dict[str, Any]:
        with self._lock:
            return copy.deepcopy(self._read_locked()["auto_learn"])

    def update_auto_learn(
        self,
        *,
        enabled: bool | None = None,
        interval_hours: int | None = None,
    ) -> dict[str, Any]:
        with self._lock:
            data = self._read_locked()
            if enabled is not None:
                data["auto_learn"]["enabled"] = bool(enabled)
            if interval_hours is not None:
                if interval_hours < 1 or interval_hours > 168:
                    raise ValueError("interval_hours phải nằm trong khoảng 1 đến 168 giờ.")
                data["auto_learn"]["interval_hours"] = int(interval_hours)
            self._write_locked(data)
            return copy.deepcopy(data["auto_learn"])

    def record_auto_learn_check(
        self,
        *,
        checked_at: str,
        trained_at: str | None = None,
        fingerprint: str | None = None,
    ) -> dict[str, Any]:
        with self._lock:
            data = self._read_locked()
            data["auto_learn"]["last_checked_at"] = checked_at
            if trained_at is not None:
                data["auto_learn"]["last_auto_trained_at"] = trained_at
            if fingerprint is not None:
                data["_last_fingerprint"] = fingerprint
            self._write_locked(data)
            return copy.deepcopy(data["auto_learn"])

    def get_last_fingerprint(self) -> str | None:
        with self._lock:
            return self._read_locked().get("_last_fingerprint")

    def get_curation(self) -> dict[str, Any]:
        with self._lock:
            data = self._read_locked()
            return {
                "featured_rules": copy.deepcopy(data["featured_rules"]),
                "bundle_samples": copy.deepcopy(data["bundle_samples"]),
            }

    def update_featured_rules(
        self,
        *,
        min_rating: float | None = None,
        min_sold_count: int | None = None,
        overrides: dict[str, bool | None] | None = None,
        replace_overrides: bool = True,
    ) -> dict[str, Any]:
        with self._lock:
            data = self._read_locked()
            rules = data["featured_rules"]
            if min_rating is not None:
                if min_rating < 0.0 or min_rating > 5.0:
                    raise ValueError("min_rating phải nằm trong khoảng 0 đến 5.")
                rules["min_rating"] = round(float(min_rating), 2)
            if min_sold_count is not None:
                if min_sold_count < 0:
                    raise ValueError("min_sold_count không được âm.")
                rules["min_sold_count"] = int(min_sold_count)
            if overrides is not None:
                next_overrides: dict[str, bool] = {} if replace_overrides else dict(rules["overrides"])
                for k, v in overrides.items():
                    key = str(k).strip()
                    if not key:
                        continue
                    if v is None:
                        next_overrides.pop(key, None)
                    else:
                        next_overrides[key] = bool(v)
                rules["overrides"] = next_overrides
            self._write_locked(data)
            return copy.deepcopy(rules)

    def add_bundle_sample(
        self,
        main_product_id: str | int,
        companion_product_ids: list[str | int],
        *,
        sample_id: str | None = None,
    ) -> dict[str, Any]:
        main_id = str(main_product_id).strip()
        if not main_id:
            raise ValueError("Thiếu main_product_id.")
        companions: list[str] = []
        seen: set[str] = {main_id}
        for cid in companion_product_ids:
            cleaned = str(cid).strip()
            if cleaned and cleaned not in seen:
                seen.add(cleaned)
                companions.append(cleaned)
        if not companions:
            raise ValueError("Cần ít nhất 1 sản phẩm mua kèm khác với sản phẩm chính.")

        item = {
            "id": uuid.uuid4().hex[:12],
            "main_product_id": main_id,
            "companion_product_ids": companions,
            "created_at": _utc_now_iso(),
        }
        with self._lock:
            data = self._read_locked()
            samples = data["bundle_samples"]
            if sample_id is None:
                samples.append(item)
            else:
                index = next((i for i, sample in enumerate(samples) if sample["id"] == sample_id), None)
                if index is None:
                    raise KeyError(sample_id)
                item["id"] = sample_id
                item["created_at"] = samples[index]["created_at"]
                samples[index] = item
            self._write_locked(data)
        return copy.deepcopy(item)

    def delete_bundle_sample(self, sample_id: str) -> bool:
        with self._lock:
            data = self._read_locked()
            before = len(data["bundle_samples"])
            data["bundle_samples"] = [s for s in data["bundle_samples"] if s.get("id") != sample_id]
            if len(data["bundle_samples"]) == before:
                return False
            self._write_locked(data)
            return True


curation_store = CurationStore()
