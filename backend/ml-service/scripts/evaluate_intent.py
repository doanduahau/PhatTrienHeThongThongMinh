"""Tái lập Bảng 4.1a từ dữ liệu ban đầu, chỉ huấn luyện trong bộ nhớ."""

import pandas as pd
from sklearn.metrics import confusion_matrix, f1_score
from sklearn.model_selection import train_test_split

from src.algorithms.nb_regex.intent_classifier import IntentClassifier
from src.algorithms.nb_regex.text_utils import normalize_for_model
from src.core.config import ROOT_DIR
from src.services.data_sync import SEARCH_CSV


def evaluate() -> None:
    data = pd.read_csv(ROOT_DIR / "data" / SEARCH_CSV).dropna(subset=["text", "intent"])
    data["normalized"] = data["text"].map(normalize_for_model)
    if data.groupby("normalized")["intent"].nunique().max() > 1:
        raise ValueError("Cùng một câu sau chuẩn hóa có nhiều nhãn. Hãy kiểm tra CSV.")
    unique = data.drop_duplicates(subset="normalized")
    train, test = train_test_split(
        unique, test_size=0.2, stratify=unique["intent"], random_state=42,
    )
    model = IntentClassifier().train(train["text"].tolist(), train["intent"].tolist())
    truth = test["intent"]
    predicted = model.pipeline.predict(test["text"].tolist())
    baseline = [train["intent"].mode().iloc[0]] * len(test)
    print(f"{len(data)} câu, {len(unique)} câu khác nhau, học {len(train)}, kiểm tra {len(test)}.")
    print(f"Macro-F1 của nhãn phổ biến nhất: {f1_score(truth, baseline, average='macro'):.4f}")
    print(f"Macro-F1 của bộ phân loại: {f1_score(truth, predicted, average='macro'):.4f}")
    print("Hàng là nhãn thật, cột là dự đoán. Thứ tự là tìm sản phẩm, ngoài phạm vi.")
    print(confusion_matrix(truth, predicted, labels=["tim_kiem_san_pham", "ngoai_pham_vi"]))


if __name__ == "__main__":
    evaluate()
