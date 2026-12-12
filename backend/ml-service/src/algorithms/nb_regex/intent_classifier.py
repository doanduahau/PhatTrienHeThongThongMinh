"""Tang 3: phan loai intent bang TF-IDF + MultinomialNB (Naive Bayes)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline

from .text_utils import normalize_for_model


class IntentClassifier:
    """Pipeline TF-IDF + MultinomialNB (Naive Bayes).

    MultinomialNB cung cap truc tiep predict_proba() de tra ve
    confidence score trong khoang 0.0 - 1.0.
    """

    def __init__(self, cv: int = 5, alpha: float = 1.0) -> None:
        self.cv = cv
        self.alpha = alpha
        self.pipeline: Pipeline = self._build_pipeline(alpha)
        self.classes_: list[str] = []

    @staticmethod
    def _build_pipeline(alpha: float = 1.0) -> Pipeline:
        return Pipeline(
            [
                (
                    "tfidf",
                    TfidfVectorizer(
                        ngram_range=(1, 2),
                        max_df=0.9,
                        min_df=1,
                        preprocessor=normalize_for_model,
                        token_pattern=r"(?u)\b\w+\b",
                    ),
                ),
                (
                    "clf",
                    MultinomialNB(alpha=alpha),
                ),
            ]
        )

    # ------------------------------------------------------------------
    def train(self, texts: list[str], labels: list[str]) -> "IntentClassifier":
        if not texts or len(texts) != len(labels):
            raise ValueError("texts va labels phai khac rong va cung do dai")

        if len(set(labels)) < 2:
            raise ValueError("Can it nhat 2 intent de huan luyen")

        self.pipeline.fit(texts, labels)
        self.classes_ = [str(c) for c in self.pipeline.classes_]
        return self

    # ------------------------------------------------------------------
    def predict(self, text: str) -> dict[str, Any]:
        self._ensure_trained()
        tfidf = self.pipeline.named_steps.get("tfidf")
        is_oov = False
        if tfidf is not None:
            vec = tfidf.transform([text])
            if vec.nnz == 0:
                is_oov = True

        probabilities = self.pipeline.predict_proba([text])[0]
        best = int(np.argmax(probabilities))
        return {
            "intent": str(self.pipeline.classes_[best]),
            "confidence": round(float(probabilities[best]), 4),
            "is_oov": is_oov,
        }


    # ------------------------------------------------------------------
    def save(self, path: str | Path) -> Path:
        self._ensure_trained()
        target = Path(path)
        target.parent.mkdir(parents=True, exist_ok=True)
        joblib.dump(
            {
                "pipeline": self.pipeline,
                "classes": self.classes_,
                "cv": self.cv,
                "format_version": 1,
            },
            target,
        )
        return target

    @classmethod
    def load(cls, path: str | Path) -> "IntentClassifier":
        source = Path(path)
        if not source.exists():
            raise FileNotFoundError(
                f"Khong tim thay model: {source}. Hay kich hoat POST /admin/train hoac src.services.trainer truoc."
            )
        payload = joblib.load(source)
        model = cls(cv=int(payload.get("cv", 5)))
        model.pipeline = payload["pipeline"]
        model.classes_ = [str(c) for c in payload.get("classes", [])]
        return model

    # ------------------------------------------------------------------
    def _ensure_trained(self) -> None:
        if not self.classes_:
            raise RuntimeError("Model chua duoc huan luyen hoac chua duoc load.")
