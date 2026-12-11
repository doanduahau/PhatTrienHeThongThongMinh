"""Script huấn luyện riêng mô hình Decision Tree (Sản phẩm nổi bật).

Cách chạy (từ thư mục ``backend/ml-service``):
    .\\venv\\Scripts\\python.exe scripts\\train_featured.py
    .\\venv\\Scripts\\python.exe scripts\\train_featured.py --source csv
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pandas as pd

_SCRIPTS_DIR = Path(__file__).resolve().parent
if str(_SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(_SCRIPTS_DIR))

from train_utils import DATA_DIR, MODELS_DIR, ensure_root_in_path, run_single_trainer, write_manifest

ensure_root_in_path()


def train_featured(source: str = "db") -> None:
    """Train cây quyết định với dữ liệu hiện có, không tạo đơn hàng giả."""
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

    print("\n" + "=" * 60)
    print("▶ HUẤN LUYỆN: Decision Tree (Sản phẩm nổi bật)")
    print("=" * 60)
    csv_path = DATA_DIR / "featured(SanPhamNoiBat).csv"
    if source == "db":
        from src.db.repository import fetch_featured_products_df

        df = fetch_featured_products_df()
    else:
        df = pd.read_csv(csv_path)

    if df.empty:
        raise ValueError("Không có sản phẩm để train model nổi bật.")
    if source == "db" or "featured_label" not in df:
        df["featured_label"] = make_demo_labels(df)
        df["label_source"] = "demo_rule_v1"
    # Nhãn chỉ nằm trong CSV huấn luyện, không ghi ngược vào database.
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    df.to_csv(csv_path, index=False, encoding="utf-8")
    df = pd.read_csv(csv_path)
    labels = df["featured_label"].astype(int)
    counts = labels.value_counts()
    if set(counts.index) != {0, 1}:
        raise ValueError("Cần đủ nhãn Nổi bật (1) và Bình thường (0); không tự tạo thêm dữ liệu.")

    label_source = ",".join(sorted(df.get("label_source", pd.Series(["csv_supplied"])).astype(str).unique()))
    metrics = {
        "data_source": source,
        "samples": len(df),
        "features": list(FEATURE_COLUMNS),
        "label_source": label_source,
        "label_policy": DEMO_LABEL_POLICY if label_source == "demo_rule_v1" else "featured_label supplied in CSV",
        "label_counts": {str(k): int(v) for k, v in counts.items()},
        "delivered_units": int(df["sold_count"].sum()),
        "constant_features": [col for col in FEATURE_COLUMNS if df[col].nunique() <= 1],
        "validation_note": "Holdout measures agreement with supplied labels; demo labels do not validate real-world popularity.",
    }
    if len(df) >= 10 and counts.min() >= 2:
        train_df, test_df = train_test_split(df, test_size=0.2, stratify=labels, random_state=42)
        trial = FeaturedProductsRanker().fit(train_df, train_df["featured_label"])
        prediction = trial.classifier.predict(feature_frame(test_df))
        metrics["holdout_label_agreement"] = round(float(accuracy_score(test_df["featured_label"], prediction)), 4)
        metrics["holdout_samples"] = len(test_df)

    ranker = FeaturedProductsRanker().fit(df, labels)
    metrics["tree_depth"] = int(ranker.classifier.get_depth())
    metrics["tree_leaves"] = int(ranker.classifier.get_n_leaves())
    metrics["feature_importances"] = dict(zip(FEATURE_COLUMNS, map(float, ranker.classifier.feature_importances_)))
    metrics["tree_rules"] = export_text(ranker.classifier, feature_names=list(FEATURE_COLUMNS))
    save_path = MODELS_DIR / "featured_model.joblib"
    ranker.save(save_path)
    write_manifest(save_path, metrics, source_script=Path(__file__).name)
    print(json.dumps({k: v for k, v in metrics.items() if k != "tree_rules"}, ensure_ascii=False, indent=2))
    print(f"Model: {save_path}")
    print(f"Training snapshot: {csv_path}")
    print(metrics["tree_rules"])


if __name__ == "__main__":
    run_single_trainer(
        description="Huấn luyện mô hình Decision Tree (Sản phẩm nổi bật)",
        train_fn=train_featured,
        default_source="csv",
    )
