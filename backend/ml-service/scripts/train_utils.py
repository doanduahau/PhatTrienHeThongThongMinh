"""Tiện ích dùng chung cho các script huấn luyện mô hình ML."""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable

# Đường dẫn thư mục gốc service (backend/ml-service)
ROOT_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT_DIR / "data"
MODELS_DIR = ROOT_DIR / "models"


def ensure_root_in_path() -> None:
    """Cho phép import package `src` khi chạy script trực tiếp."""
    if str(ROOT_DIR) not in sys.path:
        sys.path.insert(0, str(ROOT_DIR))


def write_manifest(
    model_path: Path,
    metrics: dict | None = None,
    source_script: str = "train.py",
) -> Path:
    """Ghi manifest cạnh model để service báo được version/ngày train."""
    now = datetime.now(tz=timezone.utc)
    payload = {
        "version": now.strftime("%Y%m%d%H%M%S"),
        "trained_at": now.isoformat(),
        "source": source_script,
        "metrics": metrics or {},
    }
    target = model_path.with_suffix(".manifest.json")
    target.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return target


def run_single_trainer(
    description: str,
    train_fn: Callable[[str], None],
    default_source: str = "csv",
) -> None:
    """Entrypoint CLI chuẩn cho từng script huấn luyện riêng lẻ."""
    parser = argparse.ArgumentParser(description=description)
    parser.add_argument(
        "--source",
        choices=["csv", "db"],
        default=default_source,
        help=f"Nguồn dữ liệu huấn luyện: 'csv' hoặc 'db' (mặc định: '{default_source}')",
    )
    args = parser.parse_args()
    try:
        train_fn(args.source)
    except Exception as exc:
        print(f"\n❌ LỖI TRONG QUÁ TRÌNH HUẤN LUYỆN: {exc}", file=sys.stderr)
        sys.exit(1)
