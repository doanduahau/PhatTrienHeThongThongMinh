"""Khối Tìm kiếm thông minh dùng Multinomial Naive Bayes + TF-IDF + Regex.

Kết hợp:
1. TF-IDF biểu diễn câu truy vấn. Multinomial Naive Bayes phân loại ý định thành
   tim_kiem_san_pham hoặc ngoai_pham_vi.
2. Regex Rules: Bóc tách ràng buộc cứng (giá min/max, danh mục, kết nối, cân nặng...).

Business service ánh xạ kết quả parse sang truy vấn Prisma.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

from .constants import INTENT_LABELS
from .hard_rules import extract_hard_constraints
from .intent_classifier import IntentClassifier

from src.core.config import MODELS_DIR


DEFAULT_MODEL_PATH = MODELS_DIR / "intent_model.joblib"


class SmartSearchEngine:
    """Phân tích câu tìm kiếm và trả về các ràng buộc để business service truy vấn DB."""

    def __init__(self, model_path: str | Path | None = None) -> None:
        target_path = Path(model_path) if model_path else DEFAULT_MODEL_PATH
        self.model_path = target_path if target_path.exists() else None
        self.classifier: IntentClassifier | None = None
        if self.model_path and self.model_path.exists():
            self.classifier = IntentClassifier.load(self.model_path)

    def process_query(self, query: str) -> dict[str, Any]:
        """Phân tích câu truy vấn của người dùng từ thanh tìm kiếm."""
        cleaned_query = query.strip()
        if not cleaned_query:
            return {
                "query": query,
                "is_search": False,
                "intent": "ngoai_pham_vi",
                "confidence": 1.0,
                "hard_constraints": {},
                "should_query_db": False,
                "message": "Truy vấn rỗng",
            }

        # 1. Bóc tách ràng buộc cứng (Regex)
        hard_constraints = extract_hard_constraints(cleaned_query)

        # Kiểm tra xem có chứa bất kỳ thuộc tính/từ khóa sản phẩm máy tính nào không
        has_domain_features = (
            bool(hard_constraints.get("categories"))
            or bool(hard_constraints.get("brands"))
            or hard_constraints.get("keyword") is not None
            or hard_constraints.get("min_price") is not None
            or hard_constraints.get("max_price") is not None
            or bool(hard_constraints.get("connectivity"))
            or hard_constraints.get("min_weight_g") is not None
            or hard_constraints.get("max_weight_g") is not None
            or hard_constraints.get("polling_rate_hz") is not None
            or hard_constraints.get("hotswap") is not None
            or hard_constraints.get("mac_support") is not None
            or hard_constraints.get("has_mic") is not None
            or hard_constraints.get("noise_cancelling") is not None
            or hard_constraints.get("silent") is not None
            or hard_constraints.get("layout")
            or hard_constraints.get("rapid_trigger") is not None
            or hard_constraints.get("hand_orientation")
            or hard_constraints.get("switch_type")
            or hard_constraints.get("switch")
            or hard_constraints.get("headphone_type")
        )

        # 2. Phân loại ý định bằng Multinomial Naive Bayes trên đặc trưng TF-IDF
        if self.classifier:
            pred = self.classifier.predict(cleaned_query)
            intent = pred["intent"]
            confidence = pred["confidence"]
            is_oov = pred.get("is_oov", False)
        else:
            intent = "tim_kiem_san_pham" if has_domain_features else "ngoai_pham_vi"
            confidence = 0.5
            is_oov = False

        # Kết hợp kết quả phân loại ý định với ràng buộc từ regex.
        if has_domain_features:
            # Chứa các từ khóa danh mục / hãng / thông số phụ kiện máy tính rõ ràng
            intent = "tim_kiem_san_pham"
            confidence = max(confidence, 0.92)
            should_query_db = True
        elif is_oov:
            # Toàn bộ từ ngữ nằm ngoài từ điển mô hình và không có bất kỳ thuộc tính sản phẩm nào
            intent = "ngoai_pham_vi"
            confidence = 0.98
            should_query_db = False
        elif intent == "ngoai_pham_vi":
            should_query_db = False
        else:
            # Khi regex không nhận ra thuộc tính, chỉ tìm kiếm nếu mô hình đạt ngưỡng 0.75.
            should_query_db = confidence >= 0.75
            if not should_query_db:
                intent = "ngoai_pham_vi"
                confidence = round(1.0 - confidence + 0.35, 4)

        return {
            "query": cleaned_query,
            "is_search": intent == "tim_kiem_san_pham",
            "intent": intent,
            "intent_label": INTENT_LABELS.get(intent, intent),
            "confidence": min(1.0, confidence),
            "hard_constraints": hard_constraints,
            "should_query_db": should_query_db,
        }
