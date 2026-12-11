"""Script huấn luyện riêng mô hình Cosine Similarity (Sản phẩm tương tự).

Cách chạy (từ thư mục ``backend/ml-service``):
    .\\venv\\Scripts\\python.exe scripts\\train_cosine.py
    .\\venv\\Scripts\\python.exe scripts\\train_cosine.py --source db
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


def train_cosine(source: str = "csv") -> None:
    """Huấn luyện mô hình Cosine Similarity (Sản phẩm tương tự)."""
    print("\n" + "=" * 60)
    print("▶ HUẤN LUYỆN: Cosine Similarity (Sản phẩm tương tự)")
    print("=" * 60)
    from src.algorithms.knn.model import SimilarProductsRecommender

    recommender = SimilarProductsRecommender()
    if source == "db":
        print("  - Nạp dữ liệu từ PostgreSQL Supabase...")
        recommender.fit_from_db()
    else:
        csv_path = DATA_DIR / "knn(SanPhamTuongTu).csv"
        print(f"  - Đọc dữ liệu từ file: {csv_path}...")
        df = pd.read_csv(csv_path)
        print(f"    + Số lượng sản phẩm: {len(df)}")
        recommender.fit(df)

    save_path = MODELS_DIR / "similar_model.joblib"
    recommender.save(save_path)
    write_manifest(
        save_path,
        {"products": int(len(recommender.products_df))},
        source_script=Path(__file__).name,
    )
    print(f"  ✓ Đã lưu mô hình tại: {save_path}")

    # Demo kết quả gợi ý
    sample_pid = recommender.products_df.iloc[0]["product_id"]
    sample_name = recommender.products_df.iloc[0].get("name", "")
    recs = recommender.recommend(sample_pid, top_n=3)
    print(f"  ★ Demo gợi ý sản phẩm tương tự cho '{sample_name}' (ID={sample_pid}):")
    for r in recs:
        print(f"    -> [ID: {r['product_id']}] {r['name']} | Hãng: {r['brand']} | Sim Score: {r['similarity_score']}")


if __name__ == "__main__":
    run_single_trainer(
        description="Huấn luyện mô hình Cosine Similarity (Sản phẩm tương tự)",
        train_fn=train_cosine,
        default_source="csv",
    )
