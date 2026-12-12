import pandas as pd
import pytest

from src.algorithms.cosine_kmeans.model import PersonalizedRecommender


def test_hardware_specs_and_category_filtering_rank_products():
    rows = [
        {"product_id": 1, "category": "Chuột", "name": "FPS mouse", "brand": "Logitech", "connectivity": "Wireless", "hand_orientation": "Right", "color": "Black", "price": 1500},
        {"product_id": 10, "category": "Chuột", "name": "Pro Wireless", "brand": "Logitech", "connectivity": "Wireless", "hand_orientation": "Right", "color": "Black", "price": 1600},
        {"product_id": 11, "category": "Chuột", "name": "Office Wired", "brand": "Genius", "connectivity": "Wired", "hand_orientation": "Ambidextrous", "color": "Pink", "price": 300},
        {"product_id": 2, "category": "Bàn phím", "name": "Compact HE", "brand": "Wooting", "layout": "60%", "has_rapid_trigger": True, "has_hotswap": True, "support_macos": True},
        {"product_id": 3, "category": "Lót chuột", "name": "Control pad", "brand": "Artisan", "pad_type": "Control", "mouse_control": "High", "speed": "Slow", "size": "XL"},
        {"product_id": 4, "category": "Tai nghe", "name": "Headphones", "brand": "Sony", "headphone_type": "Over-ear", "has_mic": True, "has_anc": True},
        {"product_id": 5, "category": "Soundcard", "name": "Audio DAC", "brand": "Creative", "connectivity": "USB", "color": "Black"},
        {"product_id": 6, "category": "Ghế", "name": "Chair", "brand": "Sihoo", "color": "Gray", "max_load_kg": 130},
        {"product_id": 7, "category": "Bàn", "name": "Desk", "brand": "FlexiSpot", "color": "White", "size": "140x70", "max_load_kg": 100},
        {"product_id": 8, "category": "Arm màn hình", "name": "Monitor arm", "brand": "Ergotron", "color": "Silver", "max_load_kg": 15},
        {"product_id": 9, "category": "Phụ kiện công thái học", "name": "Footrest", "brand": "Uplift", "color": "Black"},
    ]
    interactions = pd.DataFrame([{"user_id": "u", "product_id": 1}])
    model = PersonalizedRecommender().fit(pd.DataFrame(rows), interactions)

    item_texts = model.products_df.apply(model._build_item_text, axis=1).tolist()
    assert all(bool(text) for text in item_texts)
    assert "rapid_trigger" in item_texts[3]
    assert "Control" in item_texts[4]
    assert "Over-ear" in item_texts[5]
    assert "anc" in item_texts[5]

    chuot_ranked = model.recommend("u", top_n=10, category_slugs=["chuot"])
    chuot_ids = [product["product_id"] for product in chuot_ranked]
    assert set(chuot_ids) == {"1", "10", "11"}
    assert chuot_ids.index("10") < chuot_ids.index("11")

    ranked = model.recommend("u", top_n=50, category_slugs=["ghe", "arm-man-hinh"])
    assert {product["product_id"] for product in ranked} == {"6", "8"}
    assert model.recommend("u", category_slugs=["khong-co"]) == []


@pytest.mark.parametrize("live", [False, True])
@pytest.mark.parametrize("category_models", [False, True])
def test_only_most_viewed_category_is_recommended(live, category_models):
    products = pd.DataFrame([
        {"product_id": 1, "category": "chuot", "connectivity": "Wireless"},
        {"product_id": 2, "category": "chuot", "connectivity": "Wired"},
        {"product_id": 3, "category": "ban-phim", "connectivity": "Wireless"},
        {"product_id": 4, "category": "ban-phim", "connectivity": "Wired"},
    ])
    history = pd.DataFrame([
        {"user_id": "u", "product_id": 1, "interaction_type": "view", "weight": 12},
        {"user_id": "u", "product_id": 3, "interaction_type": "view", "weight": 4},
        {"user_id": "u", "product_id": 4, "interaction_type": "view", "weight": 4},
    ])
    # Stored preferences deliberately disagree with the latest views.
    stored = history.assign(weight=[1, 10, 10]) if live else history
    model = PersonalizedRecommender().fit(products, stored)
    if not category_models:
        model.category_models = {}
    kwargs = {"user_interactions": history} if live else {}

    ranked = model.recommend("u", top_n=50, **kwargs)
    assert {item["product_id"] for item in ranked} == {"1", "2"}

    # A category page still respects its explicit category filter.
    filtered = model.recommend("u", top_n=50, category_slugs=["ban-phim"], **kwargs)
    assert {item["product_id"] for item in filtered} == {"3", "4"}


def test_equal_view_totals_keep_both_top_categories_and_cold_start_still_works():
    products = pd.DataFrame([
        {"product_id": 1, "category": "chuot", "rating": 4},
        {"product_id": 2, "category": "ban-phim", "rating": 3},
        {"product_id": 3, "category": "ghe", "rating": 5},
    ])
    history = pd.DataFrame([
        {"user_id": "u", "product_id": 1, "interaction_type": "view", "weight": 5},
        {"user_id": "u", "product_id": 2, "interaction_type": "view", "weight": 5},
        {"user_id": "u", "product_id": 3, "interaction_type": "view", "weight": 1},
    ])
    model = PersonalizedRecommender().fit(products, history)

    assert {item["product_id"] for item in model.recommend("u", top_n=50)} == {"1", "2"}
    assert model.recommend("new-user", top_n=1)[0]["product_id"] == "3"
    assert model.recommend("u", top_n=1, user_interactions=history.iloc[:0])[0]["product_id"] == "3"


def test_expired_live_history_does_not_reuse_trained_profile(monkeypatch):
    from types import SimpleNamespace
    from src.db import repository
    from src.routers import recommend
    from src.schemas import PersonalizedRequest

    stale_model = SimpleNamespace(
        user_profiles={"1": object()},
        build_user_profile=lambda history: None,
    )
    monkeypatch.setattr(recommend.store, "get", lambda key: stale_model)
    monkeypatch.setattr(recommend, "_version_of", lambda key: "test")
    monkeypatch.setattr(repository, "fetch_user_interactions", lambda **kwargs: pd.DataFrame())

    response = recommend.recommend_personalized(PersonalizedRequest(user_id="1", top_n=8))
    assert response.cold_start is True
    assert response.items == []
