"""Khối Gợi ý cho bạn (Personalized Recommendation) - Thuật toán: Cosine trên hồ sơ + K-Means.

Quy trình:
1. User Profiling: Xây dựng vector hồ sơ người dùng (User Profile Vector) dựa trên trọng số
   tương tác (đơn hàng: 5, giỏ hàng: 3) và đặc trưng sản phẩm đã tương tác trong PostgreSQL.
2. K-Means Clustering: Gom cụm người dùng thành K phân khúc sở thích.
3. Cosine Similarity & Cluster Boost: Tính độ tương đồng Cosine giữa hồ sơ người dùng
   và vector sản phẩm, kết hợp điểm phổ biến trong cụm để gợi ý cá nhân hóa.
"""

from __future__ import annotations

import re
import unicodedata
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.preprocessing import MinMaxScaler, normalize


def _slug(value: object) -> str:
    if value is None or pd.isna(value):
        return ""
    text = str(value).casefold().replace("đ", "d")
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "_", text).strip("_")


def _category_key(row: pd.Series) -> str:
    return _slug(row.get("category_slug")) or _slug(row.get("category_name", row.get("category")))


def _parse_tag_list(value: Any) -> tuple[str, ...]:
    if value is None or pd.isna(value):
        return ()
    seen: set[str] = set()
    items: list[str] = []
    for raw_part in str(value).split(","):
        cleaned = raw_part.strip()
        if cleaned and cleaned not in seen:
            seen.add(cleaned)
            items.append(cleaned)
    return tuple(items)


class PersonalizedRecommender:
    """Hệ thống gợi ý cá nhân hóa kết hợp Cosine trên hồ sơ người dùng và K-Means clustering."""

    INTERACTION_WEIGHTS = {
        "view": 5.0,
        "rating": 3.5,
        "cart": 2.5,
        "buy": 1.5,
    }

    def __init__(self, n_clusters: int = 4, random_state: int = 42) -> None:
        self.n_clusters = n_clusters
        self.random_state = random_state
        self.tfidf = TfidfVectorizer(
            ngram_range=(1, 2),
            max_df=0.9,
            min_df=1,
            token_pattern=r"(?u)\b\w+\b",
        )
        self.scaler = MinMaxScaler()
        self.kmeans: KMeans | None = None

        self.products_df: pd.DataFrame = pd.DataFrame()
        self.product_features: np.ndarray | None = None
        self.product_id_to_idx: dict[str, int] = {}
        self.user_profiles: dict[str, np.ndarray] = {}
        self.user_clusters: dict[str, int] = {}
        self.user_category_weights: dict[str, dict[str, float]] = {}
        self.cluster_popular_items: dict[int, list[str]] = {}

    def _build_profile_vector(self, group: pd.DataFrame) -> tuple[np.ndarray | None, set[str], dict[str, float]]:
        """Tính vector hồ sơ người dùng và trọng số danh mục từ tập các dòng tương tác."""
        if self.product_features is None or group.empty:
            return None, set(), {}
        profile_vec = np.zeros(self.product_features.shape[1])
        total_weight = 0.0
        items_set: set[str] = set()
        cat_weights: dict[str, float] = {}

        for _, row in group.iterrows():
            pid = str(row["product_id"])
            if pid not in self.product_id_to_idx:
                continue

            items_set.add(pid)
            base_w = self.INTERACTION_WEIGHTS.get(str(row.get("interaction_type", "")).lower(), 1.0)
            weight = float(row.get("weight", base_w) or base_w)

            idx = self.product_id_to_idx[pid]
            profile_vec += self.product_features[idx] * weight
            total_weight += weight

            cat_key = str(self.products_df.iloc[idx].get("category_key", ""))
            if cat_key:
                cat_weights[cat_key] = cat_weights.get(cat_key, 0.0) + weight

        if total_weight <= 0:
            return None, items_set, cat_weights
        return profile_vec / total_weight, items_set, cat_weights

    def build_user_profile(self, interactions_df: pd.DataFrame) -> np.ndarray | None:
        """Tạo vector hồ sơ người dùng real-time từ lịch sử tương tác mới nhất."""
        vec, _, _ = self._build_profile_vector(interactions_df)
        return vec
    @staticmethod
    def _clean_str(val: Any) -> str:
        if val is None or pd.isna(val):
            return ""
        return str(val).strip()

    def _build_item_text(self, row: pd.Series) -> str:
        category = self._clean_str(row.get("category_name")) or self._clean_str(row.get("category"))
        tags = self._clean_str(row.get("tags")).replace(",", " ")
        parts = [
            category,
            self._clean_str(row.get("brand")),
            self._clean_str(row.get("color")),
            self._clean_str(row.get("connectivity")),
            self._clean_str(row.get("hand_orientation")),
            self._clean_str(row.get("layout")),
            tags,
        ]
        return " ".join(p for p in parts if p)

    def fit_from_db(self) -> "PersonalizedRecommender":
        """Nạp dữ liệu sản phẩm và lịch sử tương tác trực tiếp từ PostgreSQL Supabase."""
        from src.db.repository import fetch_master_products_df, fetch_user_interactions

        products_df = fetch_master_products_df()
        interactions_df = fetch_user_interactions()
        return self.fit(products_df, interactions_df)

    def fit(
        self,
        products_df: pd.DataFrame,
        interactions_df: pd.DataFrame,
    ) -> "PersonalizedRecommender":
        """Huấn luyện trích xuất đặc trưng sản phẩm, hồ sơ người dùng và phân cụm K-Means."""
        if products_df.empty:
            raise ValueError("Dataframe sản phẩm rỗng, không thể huấn luyện.")

        self.products_df = products_df.copy().reset_index(drop=True)
        if "product_id" not in self.products_df.columns and "id" in self.products_df.columns:
            self.products_df["product_id"] = self.products_df["id"]

        self.products_df["product_id"] = self.products_df["product_id"].astype(str)
        raw_tags = (
            self.products_df["tags"]
            if "tags" in self.products_df.columns
            else pd.Series([""] * len(self.products_df))
        )
        tag_lists = [_parse_tag_list(val) for val in raw_tags]
        self.products_df["tag_list"] = tag_lists
        self.products_df["tags"] = [",".join(t) for t in tag_lists]
        self.products_df["category_key"] = self.products_df.apply(_category_key, axis=1)
        self.product_id_to_idx = {
            pid: idx for idx, pid in enumerate(self.products_df["product_id"])
        }

        # 1. Trích xuất đặc trưng sản phẩm từ văn bản + tag DB (CSV) + giá
        corpus = self.products_df.apply(self._build_item_text, axis=1).tolist()
        text_matrix = self.tfidf.fit_transform(corpus).toarray()
        features = [text_matrix]

        all_tag_slugs = sorted({slug for tlist in tag_lists for slug in tlist})
        if all_tag_slugs:
            tag_matrix = np.array(
                [[slug in tlist for slug in all_tag_slugs] for tlist in tag_lists],
                dtype=float,
            )
            features.append(normalize(tag_matrix) * 0.45)

        if "price" in self.products_df.columns:
            prices = self.products_df[["price"]].fillna(0).to_numpy()
            price_scaled = self.scaler.fit_transform(prices)
            features.append(price_scaled * 0.2)
        self.product_features = np.hstack(features)

        # 2. Xây dựng vector hồ sơ người dùng (User Profile Vector)
        if interactions_df.empty or "user_id" not in interactions_df.columns:
            self.user_profiles = {}
            self.user_clusters = {}
            self.user_category_weights = {}
            self.cluster_popular_items = {}
            return self

        df_inter = interactions_df.copy()
        df_inter["product_id"] = df_inter["product_id"].astype(str)
        df_inter["user_id"] = df_inter["user_id"].astype(str)

        user_profiles_dict: dict[str, np.ndarray] = {}
        user_interacted_items: dict[str, set[str]] = {}
        user_cat_weights_dict: dict[str, dict[str, float]] = {}

        for user_id, group in df_inter.groupby("user_id"):
            vec, items_set, cat_weights = self._build_profile_vector(group)
            if vec is not None:
                user_profiles_dict[user_id] = vec
                user_interacted_items[user_id] = items_set
                user_cat_weights_dict[user_id] = cat_weights

        self.user_profiles = user_profiles_dict
        self.user_category_weights = user_cat_weights_dict

        # 3. Phân cụm người dùng bằng K-Means
        if len(self.user_profiles) >= self.n_clusters:
            effective_k = min(self.n_clusters, len(self.user_profiles))
            user_ids = list(self.user_profiles.keys())
            X_users = np.array([self.user_profiles[uid] for uid in user_ids])

            self.kmeans = KMeans(n_clusters=effective_k, random_state=self.random_state, n_init=10)
            cluster_labels = self.kmeans.fit_predict(X_users)
            self.user_clusters = {uid: int(label) for uid, label in zip(user_ids, cluster_labels)}

            self.cluster_popular_items = {}
            for k in range(effective_k):
                cluster_uids = [uid for uid, lbl in self.user_clusters.items() if lbl == k]
                cluster_items = [
                    item for uid in cluster_uids for item in user_interacted_items.get(uid, [])
                ]
                if cluster_items:
                    item_counts = pd.Series(cluster_items).value_counts()
                    self.cluster_popular_items[k] = item_counts.index.tolist()[:20]
        else:
            self.user_clusters = {}
            self.cluster_popular_items = {}

        return self

    def recommend(
        self,
        user_id: str | int,
        top_n: int = 10,
        category_slugs: tuple[str, ...] | list[str] = (),
        user_interactions: pd.DataFrame | None = None,
    ) -> list[dict[str, Any]]:
        """Gợi ý top N sản phẩm cá nhân hóa cho một người dùng cụ thể."""
        if self.product_features is None:
            raise RuntimeError("Mô hình chưa được fit(). Hãy gọi fit() hoặc fit_from_db() trước.")

        uid_str = str(user_id)
        candidates = self.products_df
        if category_slugs:
            categories = {slug.replace("-", "_") for slug in category_slugs}
            keys = candidates["category_key"] if "category_key" in candidates else candidates.apply(_category_key, axis=1)
            candidates = candidates[keys.isin(categories)]

        live_vec, _, live_cat_weights = (
            self._build_profile_vector(user_interactions)
            if user_interactions is not None
            else (None, set(), {})
        )
        if live_vec is not None:
            user_vec = live_vec.reshape(1, -1)
            cluster_id = int(self.kmeans.predict(user_vec)[0]) if self.kmeans is not None else self.user_clusters.get(uid_str)
            cat_weights = live_cat_weights
        elif uid_str in self.user_profiles:
            user_vec = self.user_profiles[uid_str].reshape(1, -1)
            cluster_id = self.user_clusters.get(uid_str)
            cat_weights = self.user_category_weights.get(uid_str, {})
        else:
            return self._cold_start_recommend(top_n, candidates)

        sim_scores = cosine_similarity(user_vec, self.product_features)[0]

        if cat_weights:
            max_cat_w = max(cat_weights.values())
            if max_cat_w > 0:
                cat_keys = (
                    self.products_df["category_key"]
                    if "category_key" in self.products_df
                    else self.products_df.apply(_category_key, axis=1)
                )
                for idx, ckey in enumerate(cat_keys):
                    cw = cat_weights.get(str(ckey), 0.0)
                    if cw > 0:
                        sim_scores[idx] += 0.35 * (cw / max_cat_w)

        if cluster_id is not None and cluster_id in self.cluster_popular_items:
            popular_in_cluster = set(self.cluster_popular_items[cluster_id])
            for pid, idx in self.product_id_to_idx.items():
                if pid in popular_in_cluster:
                    sim_scores[idx] += 0.05

        indices = candidates.index.to_numpy(dtype=int)
        sorted_indices = indices[np.argsort(-sim_scores[indices], kind="stable")]

        results: list[dict[str, Any]] = []
        for idx in sorted_indices:
            row = self.products_df.iloc[idx]
            results.append({
                "product_id": str(row["product_id"]),
                "name": str(row.get("name", "")),
                "category": str(row.get("category_name", row.get("category", ""))),
                "brand": str(row.get("brand", "")),
                "price": float(row.get("price", 0.0)),
                "rating": float(row.get("rating", 0.0)),
                "image_url": str(row.get("image_url", "")),
                "match_score": round(float(sim_scores[idx]), 4),
            })
            if len(results) >= top_n:
                break

        return results

    def _cold_start_recommend(self, top_n: int, candidates: pd.DataFrame) -> list[dict[str, Any]]:
        """Gợi ý fallback cho người dùng mới dựa trên rating cao trong DB."""
        df_copy = candidates
        if "rating" in df_copy.columns:
            df_copy = df_copy.sort_values(by="rating", ascending=False)
        items = df_copy.head(top_n)
        return [
            {
                "product_id": str(row["product_id"]),
                "name": str(row.get("name", "")),
                "category": str(row.get("category_name", row.get("category", ""))),
                "brand": str(row.get("brand", "")),
                "price": float(row.get("price", 0.0)),
                "rating": float(row.get("rating", 0.0)),
                "image_url": str(row.get("image_url", "")),
                "match_score": 0.5,
            }
            for _, row in items.iterrows()
        ]

    def save(self, path: str | Path) -> Path:
        target = Path(path)
        target.parent.mkdir(parents=True, exist_ok=True)
        joblib.dump(
            {
                "products_df": self.products_df,
                "product_features": self.product_features,
                "product_id_to_idx": self.product_id_to_idx,
                "user_profiles": self.user_profiles,
                "user_clusters": self.user_clusters,
                "user_category_weights": self.user_category_weights,
                "cluster_popular_items": self.cluster_popular_items,
                "kmeans": self.kmeans,
                "n_clusters": self.n_clusters,
            },
            target,
        )
        return target

    @classmethod
    def load(cls, path: str | Path) -> "PersonalizedRecommender":
        source = Path(path)
        if not source.exists():
            raise FileNotFoundError(f"Không tìm thấy model tại {source}")
        data = joblib.load(source)
        rec = cls(n_clusters=data["n_clusters"])
        rec.products_df = data["products_df"]
        rec.product_features = data["product_features"]
        rec.product_id_to_idx = data["product_id_to_idx"]
        rec.user_profiles = data["user_profiles"]
        rec.user_clusters = data["user_clusters"]
        rec.user_category_weights = data.get("user_category_weights", {})
        rec.cluster_popular_items = data["cluster_popular_items"]
        rec.kmeans = data.get("kmeans")
        return rec
