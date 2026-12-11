"""Script huấn luyện riêng mô hình FP-Growth (Sản phẩm thường mua kèm).

Cách chạy (từ thư mục ``backend/ml-service``):
    .\\venv\\Scripts\\python.exe scripts\\train_fp_growth.py
    .\\venv\\Scripts\\python.exe scripts\\train_fp_growth.py --source db
"""

from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd

_SCRIPTS_DIR = Path(__file__).resolve().parent
if str(_SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(_SCRIPTS_DIR))

from train_utils import DATA_DIR, MODELS_DIR, ensure_root_in_path, run_single_trainer, write_manifest

ensure_root_in_path()


def train_fp_growth(source: str = "csv") -> None:
    """Huấn luyện mô hình FP-Growth (Sản phẩm thường mua kèm)."""
    print("\n" + "=" * 60)
    print("▶ HUẤN LUYỆN: FP-Growth (Thường mua kèm)")
    print("=" * 60)
    from src.algorithms.fp_growth.model import FPGrowthRecommender

    recommender = FPGrowthRecommender(min_support=0.01, min_confidence=0.1, min_lift=1.0)
    if source == "db":
        print("  - Nạp lịch sử đơn hàng từ PostgreSQL Supabase...")
        recommender.fit_from_db()
        if not recommender.rules:
            csv_path = DATA_DIR / "fp_growth(ThuongMuaKem).csv"
            print(
                f"    (Chưa có đơn hàng trong DB -> nạp giao dịch từ {csv_path.name} với Product ID 1..405 khớp DB)"
            )
            df = pd.read_csv(csv_path)
            recommender.fit(df)
    else:
        csv_path = DATA_DIR / "fp_growth(ThuongMuaKem).csv"
        print(f"  - Đọc lịch sử giao dịch từ file: {csv_path}...")
        df = pd.read_csv(csv_path)
        print(f"    + Số dòng giao dịch: {len(df)} | Số đơn hàng: {df['order_id'].nunique()}")
        recommender.fit(df)

    save_path = MODELS_DIR / "rules_model.joblib"
    recommender.save(save_path)
    write_manifest(
        save_path,
        {"rules": len(recommender.rules)},
        source_script=Path(__file__).name,
    )
    print(f"  ✓ Đã khai phá được {len(recommender.rules)} luật kết hợp mua kèm.")
    print(f"  ✓ Đã lưu mô hình tại: {save_path}")

    # Demo kết quả gợi ý
    sample_item = "1"
    recs = recommender.recommend([sample_item], top_n=3)
    print(f"  ★ Demo gợi ý mua kèm khi chọn sản phẩm ID={sample_item}:")
    if recs:
        for r in recs:
            print(f"    -> Mua kèm [ID: {r['product_id']}] | Confidence: {r['confidence']} | Lift: {r['lift']}")
    else:
        print("    (Chưa có luật kết hợp đủ ngưỡng cho sản phẩm này)")


if __name__ == "__main__":
    run_single_trainer(
        description="Huấn luyện mô hình FP-Growth (Sản phẩm thường mua kèm)",
        train_fn=train_fp_growth,
        default_source="csv",
    )
