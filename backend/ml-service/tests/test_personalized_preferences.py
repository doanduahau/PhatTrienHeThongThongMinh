import pandas as pd

from src.algorithms.cosine_kmeans.model import PersonalizedRecommender


def test_csv_tags_and_category_filtering_rank_products():
    rows = [
        {"product_id": 1, "category_slug": "chuot", "name": "FPS mouse", "tags": "game_cs2_valorant,ket_noi_khong_day"},
        {"product_id": 2, "category_slug": "ban-phim", "name": "Compact RGB", "tags": "setup_rgb,dieu_khien_chuot_ban_phim"},
        {"product_id": 3, "category_slug": "lot-chuot", "name": "Control pad", "tags": "game_moba,dieu_khien_chuot_ban_phim"},
        {"product_id": 4, "category_slug": "tai-nghe", "name": "Headphones", "tags": "am_thanh"},
        {"product_id": 5, "category_slug": "soundcard", "name": "Audio DAC", "tags": "am_thanh"},
        {"product_id": 6, "category_slug": "ghe", "name": "Chair", "tags": "setup_cong_thai_hoc,van_phong_lam_viec"},
        {"product_id": 7, "category_slug": "ban", "name": "Desk", "tags": "setup_toi_gian_minimalism,van_phong_lam_viec"},
        {"product_id": 8, "category_slug": "arm-man-hinh", "name": "Monitor arm", "tags": "setup_cong_thai_hoc"},
        {"product_id": 9, "category_slug": "phu-kien-cong-thai-hoc", "name": "Footrest", "tags": "setup_cong_thai_hoc"},
    ]
    interactions = pd.DataFrame([{"user_id": "u", "product_id": 1}])
    model = PersonalizedRecommender().fit(pd.DataFrame(rows), interactions)
    tags = model.products_df.set_index("product_id")["tag_list"]

    assert tags.map(bool).all()
    assert "game_cs2_valorant" in tags["1"]
    assert "game_moba" in tags["3"]
    assert "am_thanh" in tags["5"]
    assert "setup_cong_thai_hoc" in tags["9"]

    ranked = model.recommend("u", top_n=50, category_slugs=["ghe", "arm-man-hinh"])
    assert {product["product_id"] for product in ranked} == {"6", "8"}
    assert model.recommend("u", category_slugs=["khong-co"]) == []
