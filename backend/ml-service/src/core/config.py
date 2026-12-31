"""Cấu hình của ML service, đọc từ biến môi trường (không hardcode credential)."""

from __future__ import annotations

import os
from pathlib import Path

# Thư mục gốc service: backend/ml-service
ROOT_DIR = Path(__file__).resolve().parent.parent.parent

# Nạp .env nếu có (không bắt buộc cài python-dotenv khi chạy test).
try:  # pragma: no cover - phụ thuộc môi trường
    from dotenv import load_dotenv

    load_dotenv(ROOT_DIR / ".env")
except ImportError:  # pragma: no cover
    pass


# Chế độ demo dùng bản sao riêng để đồng bộ và huấn luyện nhiều lần.
RUNTIME_DIR = ROOT_DIR / ".demo" if os.getenv("GEAR_DEMO") == "1" else ROOT_DIR
DATA_DIR = RUNTIME_DIR / "data"
MODELS_DIR = RUNTIME_DIR / "models"


def prepare_demo() -> None:
    if RUNTIME_DIR == ROOT_DIR or RUNTIME_DIR.exists():
        return
    import shutil
    from tempfile import TemporaryDirectory

    with TemporaryDirectory(dir=ROOT_DIR) as staging:
        candidate = Path(staging) / "demo"
        for name in ("data", "models"):
            shutil.copytree(ROOT_DIR / name, candidate / name)
        try:
            candidate.rename(RUNTIME_DIR)
        except OSError:
            if not RUNTIME_DIR.is_dir():
                raise


class Settings:
    """Cấu hình tối giản, đọc trực tiếp từ process.env."""

    def __init__(self) -> None:
        self.app_name = "Gear Shop ML Service"
        self.version = "1.0.0"
        self.host = os.getenv("ML_HOST", "localhost")
        self.port = int(os.getenv("ML_PORT", "8000"))
        # Nếu đặt token, các endpoint /admin/* yêu cầu header X-Internal-Token.
        self.internal_token = os.getenv("ML_INTERNAL_TOKEN", "").strip()


settings = Settings()
