"""Kiểm tra so sánh hai phiên bản và chống trùng mẫu sau chuẩn hóa."""

import pandas as pd

from src.algorithms.nb_regex.intent_classifier import IntentClassifier
from src.services.intent_evaluation import BENCHMARK, compare_intent_models


def test_same_panel_excludes_training_queries(tmp_path):
    panel = pd.read_csv(BENCHMARK)
    texts = ["chuot may tinh", "ban phim gaming", "thoi tiet", "xin chao"]
    labels = ["tim_kiem_san_pham"] * 2 + ["ngoai_pham_vi"] * 2
    model = IntentClassifier().train(texts, labels)
    path = tmp_path / "intent.joblib"
    model.save(path)
    tests = texts + [panel.iloc[0]["text"].upper()]
    result = compare_intent_models(model, path, tests)
    assert result["samples"] == len(panel) - 1
    assert result["previous_macro_f1"] == result["macro_f1"]
    assert compare_intent_models(model, path, panel["text"].tolist())["samples"] == 0
