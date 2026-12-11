"""Huấn luyện in-process 5 mô hình ML từ các tệp CSV đã đồng bộ trong data/."""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Any

import pandas as pd

from src.config import DATA_DIR, MODELS_DIR
from src.data_sync import (
    FEATURED_CSV,
    FP_GROWTH_CSV,
    KMEANS_CSV,
    KNN_CSV,
    SVM_CSV,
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

    if "featured_label" not in df.columns:
        df["featured_label"] = make_demo_labels(df)
        df["label_source"] = "demo_rule_v1"

    labels = pd.to_numeric(df["featured_label"], errors="coerce").fillna(-1).astype(int)
    counts = labels.value_counts()
    if set(counts.index) != {0, 1}:
        raise ValueError("Cần đủ nhãn Nổi bật (1) và Bình thường (0) để huấn luyện.")

    label_source = ",".join(sorted(df.get("label_source", pd.Series(["csv_supplied"])).astype(str).unique()))
    sold_series = pd.to_numeric(df.get("sold_count", 0), errors="coerce").fillna(0)
    metrics: dict[str, Any] = {
        "data_source": "csv",
        "samples": int(len(df)),
        "features": list(FEATURE_COLUMNS),
        "label_source": label_source,
        "label_policy": DEMO_LABEL_POLICY if label_source == "demo_rule_v1" else "featured_label supplied in CSV",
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
        source="src.training.train_featured",
        metrics=metrics,
    )
    return metrics


def train_similar(
    data_dir: Path = DATA_DIR,
    models_dir: Path = MODELS_DIR,
) -> dict[str, Any]:
    """Huấn luyện Cosine Similarity (sản phẩm tương tự) từ CSV."""
    from src.algorithms.knn.model import SimilarProductsRecommender

    csv_path = data_dir / KNN_CSV
    if not csv_path.is_file():
        raise FileNotFoundError(f"Thiếu tệp dữ liệu huấn luyện: {csv_path}")

    df = pd.read_csv(csv_path)
    recommender = SimilarProductsRecommender().fit(df)
    metrics = {
        "products": int(len(recommender.products_df)),
        "data_source": "csv",
    }
    save_path = models_dir / "similar_model.joblib"
    _save_with_staging(
        save_path,
        recommender.save,
        SimilarProductsRecommender.load,
        source="src.training.train_similar",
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
        source="src.training.train_bundles",
        metrics=metrics,
    )
    return metrics


def train_personalized(
    data_dir: Path = DATA_DIR,
    models_dir: Path = MODELS_DIR,
) -> dict[str, Any]:
    """Huấn luyện Cosine + K-Means (gợi ý cá nhân hóa) từ CSV."""
    from src.algorithms.cosine_kmeans.model import PersonalizedRecommender

    products_path = data_dir / KNN_CSV
    inter_path = data_dir / KMEANS_CSV
    if not products_path.is_file():
        raise FileNotFoundError(f"Thiếu tệp dữ liệu sản phẩm: {products_path}")
    if not inter_path.is_file():
        raise FileNotFoundError(f"Thiếu tệp dữ liệu tương tác: {inter_path}")

    products_df = pd.read_csv(products_path)
    inter_df = pd.read_csv(inter_path)
    recommender = PersonalizedRecommender(n_clusters=4, random_state=42).fit(products_df, inter_df)

    tag_col = recommender.products_df["tags"]
    exploded_tags = recommender.products_df["tag_list"].explode().dropna()
    exploded_tags = exploded_tags[exploded_tags.astype(str).str.strip() != ""]
    tag_counts = {str(k): int(v) for k, v in exploded_tags.value_counts().items()}

    metrics = {
        "users": int(len(recommender.user_profiles)),
        "products": int(len(recommender.products_df)),
        "tagged_products": int(tag_col.ne("").sum()),
        "distinct_product_tags": int(len(tag_counts)),
        "tag_counts": tag_counts,
        "clusters": int(len(set(recommender.user_clusters.values()))),
        "data_source": "csv",
    }
    save_path = models_dir / "personalized_model.joblib"
    _save_with_staging(
        save_path,
        recommender.save,
        PersonalizedRecommender.load,
        source="src.training.train_personalized",
        metrics=metrics,
    )
    return metrics


def train_search(
    data_dir: Path = DATA_DIR,
    models_dir: Path = MODELS_DIR,
) -> dict[str, Any]:
    """Huấn luyện bộ phân loại intent tìm kiếm từ CSV."""
    from src.algorithms.nb_regex.intent_classifier import IntentClassifier

    csv_path = data_dir / SVM_CSV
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
    _save_with_staging(
        save_path,
        classifier.save,
        IntentClassifier.load,
        source="src.training.train_search",
        metrics=metrics,
    )
    return metrics
