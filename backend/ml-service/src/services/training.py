"""Huấn luyện in-process 5 mô hình ML từ các tệp CSV đã đồng bộ trong data/."""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Any

import pandas as pd

from src.core.config import DATA_DIR, MODELS_DIR
from src.services.data_sync import (
    FEATURED_CSV,
    FP_GROWTH_CSV,
    KMEANS_CSV,
    PRODUCTS_DIR,
    SEARCH_CSV,
)


def _write_manifest(
    model_path: Path,
    *,
    source: str,
    metrics: dict[str, Any] | None = None,
) -> Path:
    """Ghi tệp .manifest.json cạnh file .joblib theo kiểu atomic replace."""
    now = datetime.now(tz=timezone.utc)
    payload = {
        "version": now.strftime("%Y%m%d%H%M%S"),
        "trained_at": now.isoformat(),
        "source": source,
        "metrics": metrics or {},
    }
    target = model_path.with_suffix(".manifest.json")
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp = target.with_name(f".{target.name}.{os.getpid()}.tmp")
    tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, target)
    return target


def _save_with_staging(
    model_path: Path,
    save_fn: Any,
    load_fn: Any,
    *,
    source: str,
    metrics: dict[str, Any],
) -> Path:
    """Lưu model và manifest qua thư mục tạm cùng filesystem trước khi thay thế."""
    model_path.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=model_path.parent) as staging:
        candidate = Path(staging) / model_path.name
        save_fn(candidate)
        manifest = _write_manifest(candidate, source=source, metrics=metrics)
        load_fn(candidate)
        os.replace(candidate, model_path)
        os.replace(manifest, model_path.with_suffix(".manifest.json"))
    return model_path


def train_featured(
    data_dir: Path = DATA_DIR,
    models_dir: Path = MODELS_DIR,
) -> dict[str, Any]:
    """Huấn luyện Decision Tree xếp hạng sản phẩm nổi bật từ CSV."""
    from sklearn.metrics import accuracy_score
    from sklearn.model_selection import train_test_split
    from sklearn.tree import export_text

    from src.algorithms.decision_tree.ranking import (
        DEMO_LABEL_POLICY,
        FEATURE_COLUMNS,
        FeaturedProductsRanker,
        feature_frame,
        make_demo_labels,
    )

    csv_path = data_dir / FEATURED_CSV
    if not csv_path.is_file():
        raise FileNotFoundError(f"Thiếu tệp dữ liệu huấn luyện: {csv_path}")

    df = pd.read_csv(csv_path)
    if df.empty:
        raise ValueError("Không có sản phẩm để huấn luyện model nổi bật.")

    has_supplied_labels = "featured_label" in df.columns
    if not has_supplied_labels:
        df["featured_label"] = make_demo_labels(df)

    labels = pd.to_numeric(df["featured_label"], errors="coerce").fillna(-1).astype(int)
    counts = labels.value_counts()
    if set(counts.index) != {0, 1}:
        raise ValueError("Cần đủ nhãn Nổi bật (1) và Bình thường (0) để huấn luyện.")

    sold_series = pd.to_numeric(df.get("sold_count", 0), errors="coerce").fillna(0)
    metrics: dict[str, Any] = {
        "data_source": "csv",
        "samples": int(len(df)),
        "features": list(FEATURE_COLUMNS),
        "label_policy": "featured_label supplied in CSV" if has_supplied_labels else DEMO_LABEL_POLICY,
        "label_counts": {str(k): int(v) for k, v in counts.items()},
        "delivered_units": int(sold_series.sum()),
        "constant_features": [col for col in FEATURE_COLUMNS if df[col].nunique() <= 1],
        "validation_note": "Holdout measures agreement with supplied labels; demo labels do not validate real-world popularity.",
    }
    if len(df) >= 10 and counts.min() >= 2:
        train_df, test_df = train_test_split(df, test_size=0.2, stratify=labels, random_state=42)
        trial = FeaturedProductsRanker().fit(train_df, train_df["featured_label"])
        prediction = trial.classifier.predict(feature_frame(test_df))
        metrics["holdout_label_agreement"] = round(float(accuracy_score(test_df["featured_label"], prediction)), 4)
        metrics["holdout_samples"] = int(len(test_df))

    ranker = FeaturedProductsRanker().fit(df, labels)
    metrics["tree_depth"] = int(ranker.classifier.get_depth())
    metrics["tree_leaves"] = int(ranker.classifier.get_n_leaves())
    metrics["feature_importances"] = dict(zip(FEATURE_COLUMNS, map(float, ranker.classifier.feature_importances_)))
    metrics["tree_rules"] = export_text(ranker.classifier, feature_names=list(FEATURE_COLUMNS))

    save_path = models_dir / "featured_model.joblib"
    _save_with_staging(
        save_path,
        ranker.save,
        FeaturedProductsRanker.load,
        source="src.services.training.train_featured",
        metrics=metrics,
    )
    return metrics


def _count_categories(df: pd.DataFrame) -> int:
    """Đếm số danh mục khác rỗng trong DataFrame sản phẩm."""
    for col in ("category", "category_name"):
        if col in df.columns:
            non_empty = df[col].dropna().astype(str).str.strip()
            non_empty = non_empty[non_empty != ""]
            if not non_empty.empty:
                return int(non_empty.nunique())
    return 0


def _load_products_df(
    data_dir: Path,
    *,
    missing_label: str = "huấn luyện",
) -> tuple[pd.DataFrame, int]:
    """Đọc và gộp các CSV sản phẩm theo danh mục trong PRODUCTS_DIR."""
    products_dir = data_dir / PRODUCTS_DIR
    csv_files = sorted(products_dir.glob("*.csv")) if products_dir.is_dir() else []
    if not csv_files:
        raise FileNotFoundError(f"Thiếu tệp dữ liệu {missing_label}: {products_dir}")
    return pd.concat((pd.read_csv(path) for path in csv_files), ignore_index=True), len(csv_files)


def train_similar(
    data_dir: Path = DATA_DIR,
    models_dir: Path = MODELS_DIR,
) -> dict[str, Any]:
    """Huấn luyện Cosine Similarity (sản phẩm tương tự) từ các CSV theo danh mục."""
    from src.algorithms.knn.model import SimilarProductsRecommender

    df, file_count = _load_products_df(data_dir, missing_label="huấn luyện")

    recommender = SimilarProductsRecommender().fit(df)
    metrics = {
        "products": int(len(recommender.products_df)),
        "categories": _count_categories(recommender.products_df),
        "files": file_count,
        "data_source": "csv",
    }
    save_path = models_dir / "similar_model.joblib"
    _save_with_staging(
        save_path,
        recommender.save,
        SimilarProductsRecommender.load,
        source="src.services.training.train_similar",
        metrics=metrics,
    )
    return metrics


def train_bundles(
    data_dir: Path = DATA_DIR,
    models_dir: Path = MODELS_DIR,
) -> dict[str, Any]:
    """Huấn luyện FP-Growth (thường mua kèm) từ CSV."""
    from src.algorithms.fp_growth.model import FPGrowthRecommender

    csv_path = data_dir / FP_GROWTH_CSV
    if not csv_path.is_file():
        raise FileNotFoundError(f"Thiếu tệp dữ liệu huấn luyện: {csv_path}")

    df = pd.read_csv(csv_path)
    recommender = FPGrowthRecommender(min_support=0.01, min_confidence=0.1, min_lift=1.0).fit(df)
    metrics = {
        "rules": int(len(recommender.rules)),
        "data_source": "csv",
    }
    save_path = models_dir / "rules_model.joblib"
    _save_with_staging(
        save_path,
        recommender.save,
        FPGrowthRecommender.load,
        source="src.services.training.train_bundles",
        metrics=metrics,
    )
    return metrics


def train_personalized(
    data_dir: Path = DATA_DIR,
    models_dir: Path = MODELS_DIR,
) -> dict[str, Any]:
    """Huấn luyện Cosine + K-Means (gợi ý cá nhân hóa) từ CSV."""
    from src.algorithms.cosine_kmeans.model import PersonalizedRecommender

    products_df, product_file_count = _load_products_df(data_dir, missing_label="sản phẩm")

    inter_path = data_dir / KMEANS_CSV
    if not inter_path.is_file():
        raise FileNotFoundError(f"Thiếu tệp dữ liệu tương tác: {inter_path}")

    inter_df = pd.read_csv(inter_path)
    recommender = PersonalizedRecommender(n_clusters=4, random_state=42).fit(products_df, inter_df)

    metrics = {
        "users": int(len(recommender.user_profiles)),
        "products": int(len(recommender.products_df)),
        "categories": _count_categories(recommender.products_df),
        "product_files": product_file_count,
        "clusters": int(len(set(recommender.user_clusters.values()))),
        "data_source": "csv",
    }
    save_path = models_dir / "personalized_model.joblib"
    _save_with_staging(
        save_path,
        recommender.save,
        PersonalizedRecommender.load,
        source="src.services.training.train_personalized",
        metrics=metrics,
    )
    return metrics


def train_search(
    data_dir: Path = DATA_DIR,
    models_dir: Path = MODELS_DIR,
) -> dict[str, Any]:
    """Huấn luyện bộ phân loại intent tìm kiếm từ CSV."""
    from src.algorithms.nb_regex.intent_classifier import IntentClassifier
    from src.services.intent_evaluation import compare_intent_models

    csv_path = data_dir / SEARCH_CSV
    if not csv_path.is_file():
        raise FileNotFoundError(f"Thiếu tệp dữ liệu huấn luyện: {csv_path}")

    df = pd.read_csv(csv_path).dropna(subset=["text", "intent"])
    if df.empty:
        raise ValueError("Dữ liệu huấn luyện tìm kiếm rỗng.")

    classifier = IntentClassifier(cv=5)
    classifier.train(df["text"].astype(str).tolist(), df["intent"].astype(str).tolist())
    metrics = {
        "intents": int(df["intent"].nunique()),
        "samples": int(len(df)),
        "data_source": "csv",
    }
    save_path = models_dir / "intent_model.joblib"
    metrics["comparison"] = compare_intent_models(
        classifier, save_path, df["text"].astype(str).tolist()
    )
    _save_with_staging(
        save_path,
        classifier.save,
        IntentClassifier.load,
        source="src.services.training.train_search",
        metrics=metrics,
    )
    return metrics
