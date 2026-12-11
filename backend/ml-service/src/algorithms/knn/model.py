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
    """Hệ thống gợi ý sản phẩm tương tự bằng Cosine Similarity."""

    def __init__(self) -> None:
        self.tfidf = TfidfVectorizer(
            ngram_range=(1, 2),
            max_df=0.9,
            min_df=1,
            token_pattern=r"(?u)\b\w+\b",
        )
        self.scaler = MinMaxScaler()
        self.products_df: pd.DataFrame = pd.DataFrame()
        self.feature_matrix: np.ndarray | None = None
        self.nn_model: NearestNeighbors | None = None
        self.id_to_index: dict[str, int] = {}
        self.index_to_id: dict[int, str] = {}

    @staticmethod
    def _clean_str(val: Any) -> str:
        if val is None or pd.isna(val):
            return ""
        return str(val).strip()

    def _build_content_text(self, row: pd.Series) -> str:
        """Kết hợp các trường thông số kỹ thuật cốt lõi thành chuỗi đặc trưng ngữ nghĩa."""
        switch = (
            self._clean_str(row.get("switch"))
            or self._clean_str(row.get("mouse_switch"))
            or self._clean_str(row.get("keyboard_switch"))
        )
        category = self._clean_str(row.get("category_name")) or self._clean_str(row.get("category"))
        tags = self._clean_str(row.get("tags")).replace(",", " ")
        parts = [
            category,
            self._clean_str(row.get("brand")),
            self._clean_str(row.get("color")),
            self._clean_str(row.get("connectivity")),
            self._clean_str(row.get("hand_orientation")),
            switch,
            self._clean_str(row.get("sensor")),
            self._clean_str(row.get("layout")),
            tags,
        ]

        return " ".join(p for p in parts if p)

    def fit_from_db(self) -> "SimilarProductsRecommender":
        """Nạp dữ liệu 405 sản phẩm trực tiếp từ PostgreSQL Supabase và huấn luyện ma trận Cosine."""
        from src.db.repository import fetch_master_products_df

        df = fetch_master_products_df()
        return self.fit(df)

    def fit(self, products_df: pd.DataFrame) -> "SimilarProductsRecommender":
        """Xây dựng ma trận đặc trưng và ma trận Cosine Similarity từ dataframe sản phẩm."""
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

        # 1. Trích xuất đặc trưng văn bản bằng TF-IDF
        corpus = self.products_df.apply(self._build_content_text, axis=1).tolist()
        text_features = self.tfidf.fit_transform(corpus).toarray()

        # 2. Chuẩn hóa các thuộc tính số (hỗ trợ cả polling_rate_hz từ DB và polling_rate từ CSV)
        if "polling_rate_hz" not in self.products_df.columns and "polling_rate" in self.products_df.columns:
            self.products_df["polling_rate_hz"] = self.products_df["polling_rate"]

        numeric_cols = [c for c in ("price", "weight_g", "polling_rate_hz") if c in self.products_df.columns]
        if numeric_cols:
            numeric_df = self.products_df[numeric_cols].apply(pd.to_numeric, errors="coerce").fillna(0)
            numeric_scaled = self.scaler.fit_transform(numeric_df.to_numpy())
            self.feature_matrix = np.hstack([text_features, numeric_scaled * 0.25])
        else:
            self.feature_matrix = text_features

        # 3. Huấn luyện mô hình kNN với khoảng cách Cosine
        self.nn_model = NearestNeighbors(metric="cosine", algorithm="brute")
        self.nn_model.fit(self.feature_matrix)
        return self

    def recommend(
        self,
        product_id: str | int,
        top_n: int = 10,
        same_category_only: bool = False,
    ) -> list[dict[str, Any]]:
        """Lấy danh sách top N sản phẩm tương tự với một sản phẩm mục tiêu (sắp xếp giảm dần)."""
        if self.nn_model is None or self.feature_matrix is None:
            raise RuntimeError("Mô hình chưa được fit(). Hãy gọi fit() hoặc fit_from_db() trước.")

        pid_str = str(product_id)
        if pid_str not in self.id_to_index:
            raise KeyError(f"Không tìm thấy product_id '{pid_str}' trong hệ thống.")

        idx = self.id_to_index[pid_str]
        total_items = len(self.products_df)
        n_neighbors = total_items if same_category_only else min(total_items, top_n + 1)
        distances, indices = self.nn_model.kneighbors(
            self.feature_matrix[idx : idx + 1],
            n_neighbors=n_neighbors,
        )

        cat_col = (
            "category_name"
            if "category_name" in self.products_df.columns
            else ("category" if "category" in self.products_df.columns else None)
        )
        target_cat = self.products_df.loc[idx, cat_col] if cat_col else None

        results: list[dict[str, Any]] = []
        for dist, i in zip(distances[0], indices[0]):
            if i == idx:
                continue  # Bỏ qua chính nó

            row = self.products_df.iloc[i]
            if same_category_only and cat_col and target_cat and row.get(cat_col) != target_cat:
                continue

            sim_score = 1.0 - float(dist)
            results.append({
                "product_id": str(row["product_id"]),
                "name": str(row.get("name", "")),
                "category": str(row.get("category_name", row.get("category", ""))),
                "brand": str(row.get("brand", "")),
                "price": float(row.get("price", 0.0)),
                "rating": float(row.get("rating", 0.0)),
                "image_url": str(row.get("image_url", "")),
                "similarity_score": round(sim_score, 4),
            })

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
        else:
            # Tương thích ngược với artifact cũ chỉ lưu similarity_matrix
            recommender.fit(data["products_df"])
        return recommender
