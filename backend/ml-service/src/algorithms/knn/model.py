"""Khối Sản phẩm tương tự (Similar Products) - Thuật toán: Cosine Similarity.

Xây dựng ma trận đặc trưng từ thuộc tính sản phẩm trong PostgreSQL Supabase
(Tên, Danh mục, Thương hiệu, Màu sắc, Kết nối, Cân nặng, Switch, Sensor, Layout, Form tay...),
sau đó tính độ tương đồng Cosine để tìm ra các sản phẩm tương đồng nhất.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import MinMaxScaler


class SimilarProductsRecommender:
    """Hệ thống gợi ý sản phẩm tương tự bằng Cosine Similarity theo từng danh mục."""

    _NUMERIC_COLS = ("price", "weight_g", "polling_rate_hz", "max_load_kg")
    _NUMERIC_WEIGHT = 0.25

    def __init__(self) -> None:
        self.tfidf = self._new_tfidf()
        self.scaler = MinMaxScaler()
        self.products_df: pd.DataFrame = pd.DataFrame()
        self.feature_matrix: np.ndarray | None = None
        self.nn_model: NearestNeighbors | None = None
        self.category_models: dict[str, dict[str, Any]] = {}
        self.id_to_index: dict[str, int] = {}
        self.index_to_id: dict[int, str] = {}
        self.id_to_category: dict[str, str] = {}

    @staticmethod
    def _new_tfidf(max_df: float = 0.9) -> TfidfVectorizer:
        return TfidfVectorizer(
            ngram_range=(1, 2),
            max_df=max_df,
            min_df=1,
            token_pattern=r"(?u)\b\w+\b",
        )

    @staticmethod
    def _clean_str(val: Any) -> str:
        if val is None or pd.isna(val):
            return ""
        return str(val).strip()

    @staticmethod
    def _clean_float(val: Any) -> float:
        if val is None or pd.isna(val):
            return 0.0
        return float(val)

    @classmethod
    def _get_category_key(cls, row: pd.Series) -> str:
        raw = cls._clean_str(row.get("category_name")) or cls._clean_str(row.get("category"))
        return raw.lower()

    @classmethod
    def _build_id_to_category(cls, df: pd.DataFrame) -> dict[str, str]:
        if df.empty or "product_id" not in df.columns:
            return {}
        return {
            str(row["product_id"]): cls._get_category_key(row)
            for _, row in df.iterrows()
        }

    def _build_content_text(self, row: pd.Series) -> str:
        """Kết hợp các trường thông số kỹ thuật cốt lõi thành chuỗi đặc trưng ngữ nghĩa."""
        switch = (
            self._clean_str(row.get("switch"))
            or self._clean_str(row.get("mouse_switch"))
            or self._clean_str(row.get("keyboard_switch"))
        )
        category = self._clean_str(row.get("category_name")) or self._clean_str(row.get("category"))
        parts = [
            category,
            self._clean_str(row.get("color")),
            self._clean_str(row.get("connectivity")),
            self._clean_str(row.get("hand_orientation")),
            switch,
            self._clean_str(row.get("sensor")),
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

    def _fit_feature_space(
        self,
        sub_df: pd.DataFrame,
    ) -> tuple[TfidfVectorizer, MinMaxScaler | None, list[str], np.ndarray, NearestNeighbors]:
        """Huấn luyện TF-IDF, MinMaxScaler (chỉ cột số có dữ liệu) và NearestNeighbors cho một tập sản phẩm."""
        corpus = sub_df.apply(self._build_content_text, axis=1).tolist()
        tfidf = self._new_tfidf(max_df=0.9 if len(corpus) > 1 else 1.0)
        try:
            text_features = tfidf.fit_transform(corpus).toarray()
        except ValueError:
            tfidf = self._new_tfidf(max_df=1.0)
            try:
                text_features = tfidf.fit_transform(corpus).toarray()
            except ValueError:
                text_features = np.zeros((len(sub_df), 0), dtype=float)

        valid_numeric_cols: list[str] = []
        numeric_arrays: list[np.ndarray] = []
        for col in self._NUMERIC_COLS:
            if col not in sub_df.columns:
                continue
            series = pd.to_numeric(sub_df[col], errors="coerce")
            if series.notna().any():
                valid_numeric_cols.append(col)
                numeric_arrays.append(series.fillna(0.0).to_numpy(dtype=float))

        scaler: MinMaxScaler | None = None
        numeric_scaled: np.ndarray | None = None
        if numeric_arrays:
            scaler = MinMaxScaler()
            numeric_scaled = scaler.fit_transform(np.column_stack(numeric_arrays))

        if text_features.shape[1] > 0 and numeric_scaled is not None:
            feature_matrix = np.hstack([text_features, numeric_scaled * self._NUMERIC_WEIGHT])
        elif numeric_scaled is not None:
            feature_matrix = numeric_scaled * self._NUMERIC_WEIGHT
        elif text_features.shape[1] > 0:
            feature_matrix = text_features
        else:
            feature_matrix = np.zeros((len(sub_df), 1), dtype=float)

        nn_model = NearestNeighbors(metric="cosine", algorithm="brute")
        nn_model.fit(feature_matrix)
        return tfidf, scaler, valid_numeric_cols, feature_matrix, nn_model

    def fit_from_db(self) -> "SimilarProductsRecommender":
        """Nạp dữ liệu sản phẩm trực tiếp từ PostgreSQL Supabase và huấn luyện ma trận Cosine."""
        from src.db.repository import fetch_master_products_df

        df = fetch_master_products_df()
        return self.fit(df)

    def fit(self, products_df: pd.DataFrame) -> "SimilarProductsRecommender":
        """Xây dựng các mô hình Cosine Similarity theo từng danh mục và mô hình toàn cục dự phòng."""
        if products_df.empty:
            raise ValueError("Dataframe sản phẩm rỗng, không thể huấn luyện.")

        self.products_df = products_df.copy().reset_index(drop=True)
        if "product_id" not in self.products_df.columns and "id" in self.products_df.columns:
            self.products_df["product_id"] = self.products_df["id"]

        self.products_df["product_id"] = self.products_df["product_id"].astype(str)
        self.id_to_index = {
            pid: idx for idx, pid in enumerate(self.products_df["product_id"])
        }
        self.index_to_id = {
            idx: pid for idx, pid in enumerate(self.products_df["product_id"])
        }
        self.id_to_category = self._build_id_to_category(self.products_df)

        # 1. Mô hình toàn cục dự phòng (dùng khi same_category_only=False hoặc danh mục chỉ có 1 sản phẩm)
        self.tfidf, global_scaler, _, self.feature_matrix, self.nn_model = self._fit_feature_space(
            self.products_df
        )
        self.scaler = global_scaler if global_scaler is not None else MinMaxScaler()

        # 2. Mô hình con riêng cho từng danh mục
        self.category_models = {}
        grouped_indices: dict[str, list[int]] = {}
        for idx, row in self.products_df.iterrows():
            cat_key = self._get_category_key(row)
            if cat_key:
                grouped_indices.setdefault(cat_key, []).append(int(idx))

        for cat_key, global_indices in grouped_indices.items():
            if len(global_indices) < 2:
                continue
            cat_df = self.products_df.iloc[global_indices].reset_index(drop=True)
            cat_tfidf, cat_scaler, cat_numeric_cols, cat_matrix, cat_nn = self._fit_feature_space(cat_df)
            self.category_models[cat_key] = {
                "tfidf": cat_tfidf,
                "scaler": cat_scaler,
                "numeric_cols": cat_numeric_cols,
                "feature_matrix": cat_matrix,
                "nn_model": cat_nn,
                "global_indices": global_indices,
                "id_to_local_index": {
                    str(pid): local_idx
                    for local_idx, pid in enumerate(cat_df["product_id"])
                },
            }

        return self

    def _format_result(self, row: pd.Series, dist: float) -> dict[str, Any]:
        sim_score = 1.0 - float(dist)
        category_display = self._clean_str(row.get("category_name")) or self._clean_str(row.get("category"))
        return {
            "product_id": str(row["product_id"]),
            "name": self._clean_str(row.get("name")),
            "category": category_display,
            "brand": self._clean_str(row.get("brand")),
            "price": self._clean_float(row.get("price")),
            "rating": self._clean_float(row.get("rating")),
            "image_url": self._clean_str(row.get("image_url")),
            "similarity_score": round(sim_score, 4),
        }

    def recommend(
        self,
        product_id: str | int,
        top_n: int = 10,
        same_category_only: bool = True,
    ) -> list[dict[str, Any]]:
        """Lấy danh sách top N sản phẩm tương tự với một sản phẩm mục tiêu (sắp xếp giảm dần)."""
        if self.nn_model is None or self.feature_matrix is None:
            raise RuntimeError("Mô hình chưa được fit(). Hãy gọi fit() hoặc fit_from_db() trước.")

        pid_str = str(product_id)
        if pid_str not in self.id_to_index:
            raise KeyError(f"Không tìm thấy product_id '{pid_str}' trong hệ thống.")

        idx = self.id_to_index[pid_str]
        cat_key = self.id_to_category.get(pid_str) or self._get_category_key(self.products_df.iloc[idx])

        if same_category_only and cat_key and cat_key in self.category_models:
            cat_bundle = self.category_models[cat_key]
            local_idx = cat_bundle["id_to_local_index"].get(pid_str)
            if local_idx is not None:
                cat_total = len(cat_bundle["global_indices"])
                n_neighbors = min(cat_total, top_n + 1)
                distances, indices = cat_bundle["nn_model"].kneighbors(
                    cat_bundle["feature_matrix"][local_idx : local_idx + 1],
                    n_neighbors=n_neighbors,
                )
                results: list[dict[str, Any]] = []
                for dist, local_i in zip(distances[0], indices[0]):
                    if local_i == local_idx:
                        continue
                    orig_idx = cat_bundle["global_indices"][int(local_i)]
                    results.append(self._format_result(self.products_df.iloc[orig_idx], float(dist)))
                    if len(results) >= top_n:
                        break
                return results

        total_items = len(self.products_df)
        n_neighbors = total_items if same_category_only else min(total_items, top_n + 1)
        distances, indices = self.nn_model.kneighbors(
            self.feature_matrix[idx : idx + 1],
            n_neighbors=n_neighbors,
        )

        results = []
        for dist, i in zip(distances[0], indices[0]):
            if i == idx:
                continue  # Bỏ qua chính nó

            row = self.products_df.iloc[i]
            if same_category_only and cat_key and self._get_category_key(row) != cat_key:
                continue

            results.append(self._format_result(row, float(dist)))
            if len(results) >= top_n:
                break

        return results

    def save(self, path: str | Path) -> Path:
        target = Path(path)
        target.parent.mkdir(parents=True, exist_ok=True)
        joblib.dump(
            {
                "products_df": self.products_df,
                "feature_matrix": self.feature_matrix,
                "nn_model": self.nn_model,
                "tfidf": self.tfidf,
                "scaler": self.scaler,
                "category_models": self.category_models,
                "id_to_category": self.id_to_category,
                "id_to_index": self.id_to_index,
                "index_to_id": self.index_to_id,
            },
            target,
        )
        return target

    @classmethod
    def load(cls, path: str | Path) -> "SimilarProductsRecommender":
        source = Path(path)
        if not source.exists():
            raise FileNotFoundError(f"Không tìm thấy model tại {source}")
        data = joblib.load(source)
        recommender = cls()
        if "nn_model" in data and "feature_matrix" in data:
            recommender.products_df = data["products_df"]
            recommender.feature_matrix = data["feature_matrix"]
            recommender.nn_model = data["nn_model"]
            recommender.id_to_index = data["id_to_index"]
            recommender.index_to_id = data["index_to_id"]
            if "tfidf" in data and data["tfidf"] is not None:
                recommender.tfidf = data["tfidf"]
            if "scaler" in data and data["scaler"] is not None:
                recommender.scaler = data["scaler"]
            recommender.category_models = data.get("category_models") or {}
            recommender.id_to_category = data.get("id_to_category") or cls._build_id_to_category(
                recommender.products_df
            )
        else:
            raise ValueError("Artifact model không hợp lệ; cần huấn luyện lại.")
        return recommender
