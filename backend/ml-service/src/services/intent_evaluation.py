"""Đo hai phiên bản phân loại trên cùng các câu kiểm tra nằm ngoài tập huấn luyện."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import pandas as pd
from sklearn.metrics import f1_score

from src.algorithms.nb_regex.intent_classifier import IntentClassifier
from src.algorithms.nb_regex.text_utils import normalize_for_model

BENCHMARK = Path(__file__).with_name("intent_checks.csv")


def compare_intent_models(
    candidate: IntentClassifier, current_path: Path, training_texts: list[str],
) -> dict[str, Any]:
    checks = pd.read_csv(BENCHMARK)
    training = {normalize_for_model(text) for text in training_texts}
    checks = checks[~checks["text"].map(normalize_for_model).isin(training)]
    if checks["intent"].nunique() < 2:
        return {"status": "insufficient_independent_samples", "samples": len(checks)}

    def score(model: IntentClassifier) -> float:
        predicted = model.pipeline.predict(checks["text"].tolist())
        return round(float(f1_score(checks["intent"], predicted, average="macro", zero_division=0)), 4)

    result = {"samples": len(checks), "macro_f1": score(candidate)}
    if current_path.is_file():
        try:
            previous = IntentClassifier.load(current_path)
            result["previous_macro_f1"] = score(previous)
        except Exception:
            # Một tệp cũ bị hỏng vẫn phải cho phép huấn luyện lại từ CSV.
            result["status"] = "previous_unavailable"
    return result
