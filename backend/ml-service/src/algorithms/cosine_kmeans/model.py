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
from sklearn.preprocessing import MinMaxScaler


def _slug(value: object) -> str:
    if value is None or pd.isna(value):
        return ""
    text = str(value).casefold().replace("đ", "d")
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "_", text).strip("_")


def _category_key(row: pd.Series) -> str:
    return _slug(row.get("category_name")) or _slug(row.get("category"))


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
        self.category_models: dict[str, dict[str, Any]] = {}

    @staticmethod
    def _new_tfidf(max_df: float = 0.9) -> TfidfVectorizer:
        return TfidfVectorizer(
            ngram_range=(1, 2),
            max_df=max_df,
            min_df=1,
            token_pattern=r"(?u)\b\w+\b",
        )

    def _compute_profile_vector(
        self,
        group: pd.DataFrame,
        product_features: np.ndarray | None,
        product_id_to_idx: dict[str, int],
        products_df: pd.DataFrame | None = None,
    ) -> tuple[np.ndarray | None, set[str], dict[str, float]]:
        """Tính vector hồ sơ người dùng và trọng số danh mục từ một không gian đặc trưng."""
        if product_features is None or group.empty:
            return None, set(), {}
        profile_vec = np.zeros(product_features.shape[1], dtype=float)
        total_weight = 0.0
        items_set: set[str] = set()
        cat_weights: dict[str, float] = {}

        for _, row in group.iterrows():
            pid = str(row["product_id"])
            if pid not in product_id_to_idx:
                continue

            items_set.add(pid)
            base_w = self.INTERACTION_WEIGHTS.get(str(row.get("interaction_type", "")).lower(), 1.0)
            weight = float(row.get("weight", base_w) or base_w)

            idx = product_id_to_idx[pid]
            profile_vec += product_features[idx] * weight
            total_weight += weight

            if products_df is not None:
                cat_key = str(products_df.iloc[idx].get("category_key", ""))
                if cat_key:
                    cat_weights[cat_key] = cat_weights.get(cat_key, 0.0) + weight

        if total_weight <= 0:
            return None, items_set, cat_weights
        return profile_vec / total_weight, items_set, cat_weights

    def _build_profile_vector(self, group: pd.DataFrame) -> tuple[np.ndarray | None, set[str], dict[str, float]]:
        """Tính vector hồ sơ người dùng và trọng số danh mục từ tập các dòng tương tác."""
        return self._compute_profile_vector(
            group,
            self.product_features,
            self.product_id_to_idx,
            self.products_df,
        )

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
        parts = [
            category,
            self._clean_str(row.get("color")),
            self._clean_str(row.get("connectivity")),
            self._clean_str(row.get("hand_orientation")),
            self._clean_str(row.get("layout")),
            self._clean_str(row.get("headphone_type")),
            self._clean_str(row.get("pad_type")),
            self._clean_str(row.get("mouse_control")),
            self._clean_str(row.get("speed")),
            self._clean_str(row.get("size")),
        ]
        bool_tokens = (
            ("has_rapid_trigger", "rapid_trigger"),
            ("has_hotswap", "hotswap"),
            ("support_macos", "macos"),
            ("has_mic", "has_mic"),
            ("has_anc", "anc"),
        )
        for col, token in bool_tokens:
            val = row.get(col)
            if val is not None and not pd.isna(val) and bool(val):
                parts.append(token)
        return " ".join(p for p in parts if p)

    def fit_from_db(self) -> "PersonalizedRecommender":
        """Nạp dữ liệu sản phẩm và lịch sử tương tác trực tiếp từ PostgreSQL Supabase."""
        from src.db.repository import fetch_master_products_df, fetch_user_interactions

        products_df = fetch_master_products_df()
        interactions_df = fetch_user_interactions()
        return self.fit(products_df, interactions_df)

    def _fit_feature_space(
        self,
        sub_df: pd.DataFrame,
    ) -> tuple[TfidfVectorizer, MinMaxScaler | None, np.ndarray]:
        """Trích xuất ma trận đặc trưng (TF-IDF + giá) cho một tập sản phẩm."""
        corpus = sub_df.apply(self._build_item_text, axis=1).tolist()
        tfidf = self._new_tfidf(max_df=0.9 if len(corpus) > 1 else 1.0)
        try:
            text_matrix = tfidf.fit_transform(corpus).toarray()
        except ValueError:
            tfidf = self._new_tfidf(max_df=1.0)
            try:
                text_matrix = tfidf.fit_transform(corpus).toarray()
            except ValueError:
                text_matrix = np.zeros((len(sub_df), 0), dtype=float)

        features: list[np.ndarray] = []
        if text_matrix.shape[1] > 0:
            features.append(text_matrix)

        scaler: MinMaxScaler | None = None
        if "price" in sub_df.columns:
            price_series = pd.to_numeric(sub_df["price"], errors="coerce")
            non_null_mask = price_series.notna().to_numpy()
            if non_null_mask.any():
                scaler = MinMaxScaler()
                non_null_prices = price_series[non_null_mask].to_numpy(dtype=float).reshape(-1, 1)
                scaler.fit(non_null_prices)
                price_scaled = np.zeros((len(sub_df), 1), dtype=float)
                price_scaled[non_null_mask] = scaler.transform(non_null_prices)
                features.append(price_scaled * 0.2)

        feature_matrix = np.hstack(features) if features else np.zeros((len(sub_df), 1), dtype=float)
        return tfidf, scaler, feature_matrix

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
        self.products_df["category_key"] = self.products_df.apply(_category_key, axis=1)
        self.product_id_to_idx = {
            pid: idx for idx, pid in enumerate(self.products_df["product_id"])
        }

        # 1. Trích xuất đặc trưng sản phẩm toàn cục từ văn bản + giá
        self.tfidf, global_scaler, self.product_features = self._fit_feature_space(self.products_df)
        self.scaler = global_scaler if global_scaler is not None else MinMaxScaler()

        has_interactions = not interactions_df.empty and "user_id" in interactions_df.columns
        if has_interactions:
            df_inter = interactions_df.copy()
            df_inter["product_id"] = df_inter["product_id"].astype(str)
            df_inter["user_id"] = df_inter["user_id"].astype(str)
        else:
            df_inter = pd.DataFrame(columns=["user_id", "product_id"])

        # 2. Xây dựng mô hình con theo từng danh mục
        self.category_models = {}
        grouped_indices: dict[str, list[int]] = {}
        for idx, ckey in enumerate(self.products_df["category_key"]):
            if ckey:
                grouped_indices.setdefault(str(ckey), []).append(int(idx))

        for cat_key, global_indices in grouped_indices.items():
            cat_df = self.products_df.iloc[global_indices].reset_index(drop=True)
            cat_tfidf, cat_scaler, cat_features = self._fit_feature_space(cat_df)
            cat_id_to_idx = {
                str(pid): local_idx for local_idx, pid in enumerate(cat_df["product_id"])
            }

            cat_user_profiles: dict[str, np.ndarray] = {}
            cat_user_items: dict[str, set[str]] = {}
            if has_interactions:
                cat_inter = df_inter[df_inter["product_id"].isin(cat_id_to_idx)]
                for uid, group in cat_inter.groupby("user_id"):
                    vec, items_set, _ = self._compute_profile_vector(
                        group, cat_features, cat_id_to_idx
                    )
                    if vec is not None:
                        cat_user_profiles[str(uid)] = vec
                        cat_user_items[str(uid)] = items_set

            cat_kmeans: KMeans | None = None
            cat_user_clusters: dict[str, int] = {}
            cat_cluster_popular: dict[int, list[str]] = {}
            if len(cat_user_profiles) >= 2:
                cat_k = min(self.n_clusters, len(cat_user_profiles))
                cat_uids = list(cat_user_profiles.keys())
                X_cat = np.array([cat_user_profiles[uid] for uid in cat_uids])
                cat_kmeans = KMeans(n_clusters=cat_k, random_state=self.random_state, n_init=10)
                cat_labels = cat_kmeans.fit_predict(X_cat)
                cat_user_clusters = {uid: int(lbl) for uid, lbl in zip(cat_uids, cat_labels)}
                for k in range(cat_k):
                    c_uids = [uid for uid, lbl in cat_user_clusters.items() if lbl == k]
                    c_items = [item for uid in c_uids for item in cat_user_items.get(uid, ())]
                    if c_items:
                        cat_cluster_popular[k] = pd.Series(c_items).value_counts().index.tolist()[:20]

            self.category_models[cat_key] = {
                "tfidf": cat_tfidf,
                "scaler": cat_scaler,
                "product_features": cat_features,
                "global_indices": global_indices,
                "product_id_to_idx": cat_id_to_idx,
                "user_profiles": cat_user_profiles,
                "user_clusters": cat_user_clusters,
                "cluster_popular_items": cat_cluster_popular,
                "kmeans": cat_kmeans,
            }

        # 3. Xây dựng vector hồ sơ người dùng toàn cục (User Profile Vector)
        if not has_interactions:
            self.user_profiles = {}
            self.user_clusters = {}
            self.user_category_weights = {}
            self.cluster_popular_items = {}
            self.kmeans = None
            return self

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

        # 4. Phân cụm người dùng toàn cục bằng K-Means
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
            self.kmeans = None
            self.user_clusters = {}
            self.cluster_popular_items = {}

        return self

    @staticmethod
    def _format_result(row: pd.Series, match_score: float) -> dict[str, Any]:
        price_val = row.get("price", 0.0)
        rating_val = row.get("rating", 0.0)
        return {
            "product_id": str(row["product_id"]),
            "name": str(row.get("name", "")),
            "category": str(row.get("category_name", row.get("category", ""))),
            "brand": str(row.get("brand", "")),
            "price": 0.0 if pd.isna(price_val) else float(price_val),
            "rating": 0.0 if pd.isna(rating_val) else float(rating_val),
            "image_url": str(row.get("image_url", "")),
            "match_score": round(float(match_score), 4),
        }

    def _compute_global_scores(
        self,
        uid_str: str,
        user_vec: np.ndarray,
        cluster_id: int | None,
        cat_weights: dict[str, float],
    ) -> np.ndarray:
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

        return sim_scores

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
        normalized_cats = list(dict.fromkeys(_slug(s) for s in category_slugs if _slug(s)))
        if category_slugs:
            categories = set(normalized_cats)
            keys = candidates["category_key"] if "category_key" in candidates else candidates.apply(_category_key, axis=1)
            candidates = candidates[keys.isin(categories)]
            if candidates.empty:
                return []

        live_vec, _, live_cat_weights = (
            self._build_profile_vector(user_interactions)
            if user_interactions is not None
            else (None, set(), {})
        )
        has_live = live_vec is not None
        if user_interactions is not None and not has_live:
            return self._cold_start_recommend(top_n, candidates)
        if has_live:
            user_vec = live_vec.reshape(1, -1)
            cluster_id = int(self.kmeans.predict(user_vec)[0]) if self.kmeans is not None else self.user_clusters.get(uid_str)
            cat_weights = live_cat_weights
        elif uid_str in self.user_profiles:
            user_vec = self.user_profiles[uid_str].reshape(1, -1)
            cluster_id = self.user_clusters.get(uid_str)
            cat_weights = self.user_category_weights.get(uid_str, {})
        else:
            return self._cold_start_recommend(top_n, candidates)

        # Xác định danh mục mục tiêu để chấm điểm bằng mô hình con theo danh mục
        target_categories = normalized_cats
        if not category_slugs and cat_weights:
            highest_weight = max(cat_weights.values())
            target_categories = [key for key, weight in cat_weights.items() if weight == highest_weight]
            keys = candidates["category_key"] if "category_key" in candidates else candidates.apply(_category_key, axis=1)
            candidates = candidates[keys.isin(target_categories)]
        per_cat_scores: dict[int, float] = {}
        if target_categories and self.category_models:
            max_cat_w = max(cat_weights.values()) if cat_weights else 0.0
            for cat_key in target_categories:
                cat_bundle = self.category_models.get(cat_key)
                if not cat_bundle:
                    continue

                cat_user_vec: np.ndarray | None = None
                cat_cluster_id: int | None = None
                if has_live and user_interactions is not None:
                    cvec, _, _ = self._compute_profile_vector(
                        user_interactions,
                        cat_bundle["product_features"],
                        cat_bundle["product_id_to_idx"],
                    )
                    if cvec is not None:
                        cat_user_vec = cvec.reshape(1, -1)
                        cat_kmeans = cat_bundle.get("kmeans")
                        if cat_kmeans is not None:
                            cat_cluster_id = int(cat_kmeans.predict(cat_user_vec)[0])
                        else:
                            cat_cluster_id = cat_bundle.get("user_clusters", {}).get(uid_str)
                else:
                    stored_cvec = cat_bundle.get("user_profiles", {}).get(uid_str)
                    if stored_cvec is not None:
                        cat_user_vec = stored_cvec.reshape(1, -1)
                        cat_cluster_id = cat_bundle.get("user_clusters", {}).get(uid_str)

                if cat_user_vec is None:
                    continue

                cat_sim = cosine_similarity(cat_user_vec, cat_bundle["product_features"])[0]
                cw = cat_weights.get(cat_key, 0.0)
                cat_boost = 0.35 * (cw / max_cat_w) if max_cat_w > 0 and cw > 0 else 0.0
                popular_set = (
                    set(cat_bundle.get("cluster_popular_items", {}).get(cat_cluster_id, []))
                    if cat_cluster_id is not None
                    else set()
                )
                for pid, local_idx in cat_bundle["product_id_to_idx"].items():
                    global_idx = cat_bundle["global_indices"][local_idx]
                    score = float(cat_sim[local_idx]) + cat_boost
                    if pid in popular_set:
                        score += 0.05
                    per_cat_scores[global_idx] = score

        candidate_indices = candidates.index.to_numpy(dtype=int)
        if per_cat_scores:
            if category_slugs:
                # Nếu có các ứng viên thuộc danh mục chưa có hồ sơ riêng của user, fallback điểm toàn cục cho các ứng viên đó
                missing_indices = [idx for idx in candidate_indices if idx not in per_cat_scores]
                if missing_indices:
                    global_scores = self._compute_global_scores(uid_str, user_vec, cluster_id, cat_weights)
                    for idx in missing_indices:
                        per_cat_scores[int(idx)] = float(global_scores[idx])
                scored_indices = list(candidate_indices)
            else:
                scored_indices = [idx for idx in candidate_indices if idx in per_cat_scores]

            scored_indices.sort(key=lambda idx: -per_cat_scores[int(idx)])
            return [
                self._format_result(self.products_df.iloc[idx], per_cat_scores[int(idx)])
                for idx in scored_indices[:top_n]
            ]

        sim_scores = self._compute_global_scores(uid_str, user_vec, cluster_id, cat_weights)
        sorted_indices = candidate_indices[np.argsort(-sim_scores[candidate_indices], kind="stable")]
        return [
            self._format_result(self.products_df.iloc[idx], float(sim_scores[idx]))
            for idx in sorted_indices[:top_n]
        ]

    def _cold_start_recommend(self, top_n: int, candidates: pd.DataFrame) -> list[dict[str, Any]]:
        """Gợi ý fallback cho người dùng mới dựa trên rating cao trong DB."""
        df_copy = candidates
        if "rating" in df_copy.columns:
            df_copy = df_copy.sort_values(by="rating", ascending=False)
        items = df_copy.head(top_n)
        return [self._format_result(row, 0.5) for _, row in items.iterrows()]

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
                "category_models": self.category_models,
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
        rec.category_models = data.get("category_models") or {}
        rec.kmeans = data.get("kmeans")
        return rec
