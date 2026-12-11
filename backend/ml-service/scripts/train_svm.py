"""Script huấn luyện riêng mô hình LinearSVC + TF-IDF (Phân loại intent tìm kiếm thông minh).

Cách chạy (từ thư mục ``backend/ml-service``):
    .\\venv\\Scripts\\python.exe scripts\\train_svm.py
"""

from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd

_SCRIPTS_DIR = Path(__file__).resolve().parent
if str(_SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(_SCRIPTS_DIR))

from train_utils import DATA_DIR, MODELS_DIR, ensure_root_in_path, run_single_trainer, write_manifest

ensure_root_in_path()


def train_svm(source: str = "csv") -> None:
    """Huấn luyện mô hình LinearSVC + TF-IDF (Phân loại intent tìm kiếm thông minh)."""
    print("\n" + "=" * 60)
    print("▶ HUẤN LUYỆN: LinearSVC + TF-IDF (Tìm kiếm thông minh)")
    print("=" * 60)
    from src.algorithms.nb_regex.intent_classifier import IntentClassifier

    csv_path = DATA_DIR / "nb_regex(TimKiemThongMinh).csv"
    print(f"  - Đọc tập dữ liệu intent từ file: {csv_path}...")
    df = pd.read_csv(csv_path)
    print(f"    + Số câu huấn luyện: {len(df)}")
    print(f"    + Phân bố nhãn: {df['intent'].value_counts().to_dict()}")

    classifier = IntentClassifier(cv=5)
    classifier.train(df["text"].tolist(), df["intent"].tolist())

    save_path = MODELS_DIR / "intent_model.joblib"
    classifier.save(save_path)
    write_manifest(
        save_path,
        {"intents": int(df["intent"].nunique()), "samples": int(len(df))},
        source_script=Path(__file__).name,
    )
    print(f"  ✓ Đã lưu mô hình tại: {save_path}")

    # Demo kết quả phân loại
    test_queries = [
        "tìm chuột không dây siêu nhẹ chơi cs2",
        "thời tiết hôm nay thế nào",
    ]
    print("  ★ Demo phân loại ý định tìm kiếm:")
    for q in test_queries:
        pred = classifier.predict(q)
        print(f"    -> '{q}' => Intent: {pred['intent']} (Confidence: {pred['confidence']})")


if __name__ == "__main__":
    run_single_trainer(
        description="Huấn luyện mô hình LinearSVC + TF-IDF (Tìm kiếm thông minh)",
        train_fn=train_svm,
        default_source="csv",
    )
