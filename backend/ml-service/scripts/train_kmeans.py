"""Script huấn luyện riêng mô hình Cosine + K-Means (Gợi ý cá nhân hóa).

Cách chạy (từ thư mục ``backend/ml-service``):
    .\\venv\\Scripts\\python.exe scripts\\train_kmeans.py
    .\\venv\\Scripts\\python.exe scripts\\train_kmeans.py --source db
"""

from __future__ import annotations

import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import pandas as pd

_SCRIPTS_DIR = Path(__file__).resolve().parent
if str(_SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(_SCRIPTS_DIR))

from train_utils import DATA_DIR, MODELS_DIR, ensure_root_in_path, run_single_trainer, write_manifest

ensure_root_in_path()


def train_kmeans(source: str = "csv") -> None:
    """Huấn luyện mô hình Cosine + K-Means (Gợi ý cá nhân hóa)."""
    print("\n" + "=" * 60)
    print("▶ HUẤN LUYỆN: Cosine + K-Means (Gợi ý cho bạn)")
    print("=" * 60)
    from src.algorithms.cosine_kmeans.model import PersonalizedRecommender

    recommender = PersonalizedRecommender(n_clusters=3, random_state=42)
    if source == "db":
        print("  - Nạp dữ liệu sản phẩm & tương tác từ PostgreSQL Supabase...")
        from src.db.repository import fetch_master_products_df, fetch_user_interactions

        products_df = fetch_master_products_df()
        inter_df = fetch_user_interactions()
        if inter_df.empty:
            inter_path = DATA_DIR / "cosine_kmeans(GoiYChoBan).csv"
            print(
                f"    (Chưa có đơn hàng trong DB -> kết hợp lịch sử tương tác từ {inter_path.name} với {len(products_df)} sản phẩm DB)"
            )
            inter_df = pd.read_csv(inter_path)
        recommender.fit(products_df, inter_df)
    else:
        products_path = DATA_DIR / "knn(SanPhamTuongTu).csv"
        inter_path = DATA_DIR / "cosine_kmeans(GoiYChoBan).csv"
        print(f"  - Đọc sản phẩm: {products_path}")
        print(f"  - Đọc tương tác người dùng: {inter_path}")
        products_df = pd.read_csv(products_path)
        inter_df = pd.read_csv(inter_path)
        print(
            f"    + Sản phẩm: {len(products_df)} | Tương tác: {len(inter_df)} | Số users: {inter_df['user_id'].nunique()}"
        )
        recommender.fit(products_df, inter_df)

    save_path = MODELS_DIR / "personalized_model.joblib"
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    tag_column = recommender.products_df["tags"]
    tag_lists = recommender.products_df["tag_list"]
    tag_counts = tag_lists.explode().dropna().value_counts()
    with TemporaryDirectory(dir=MODELS_DIR) as staging:
        candidate = Path(staging) / save_path.name
        recommender.save(candidate)
        manifest = write_manifest(
            candidate,
            {
                "users": len(recommender.user_profiles),
                "products": len(recommender.products_df),
                "tagged_products": int(tag_column.ne("").sum()),
                "distinct_product_tags": int(len(tag_counts)),
                "tag_counts": {str(slug): int(cnt) for slug, cnt in tag_counts.items()},
                "clusters": len(set(recommender.user_clusters.values())),
                "data_source": source,
            },
            source_script=Path(__file__).name,
        )
        PersonalizedRecommender.load(candidate)
        candidate.replace(save_path)
        manifest.replace(save_path.with_suffix(".manifest.json"))
    print(f"  ✓ Đã tạo {len(recommender.user_profiles)} vector hồ sơ người dùng.")
    print(f"  ✓ Đã phân cụm thành {len(set(recommender.user_clusters.values()))} nhóm sở thích K-Means.")
    print(f"  ✓ Đã lưu mô hình tại: {save_path}")

    # Demo kết quả gợi ý cho user 1
    sample_user = "1"
    recs = recommender.recommend(sample_user, top_n=3)
    print(f"  ★ Demo gợi ý cá nhân hóa cho User ID={sample_user}:")
    for r in recs:
        print(f"    -> [ID: {r['product_id']}] {r['name']} | Danh mục: {r['category']} | Match: {r['match_score']}")


if __name__ == "__main__":
    run_single_trainer(
        description="Huấn luyện mô hình Cosine + K-Means (Gợi ý cá nhân hóa)",
        train_fn=train_kmeans,
        default_source="csv",
    )
