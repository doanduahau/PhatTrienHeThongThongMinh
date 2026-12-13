"""Nhãn phân loại ý định tìm kiếm; thuộc tính được trích xuất trực tiếp theo DB."""

from dataclasses import dataclass
from enum import Enum


class IntentEnum(str, Enum):
    TIM_KIEM_SAN_PHAM = "tim_kiem_san_pham"
    NGOAI_PHAM_VI = "ngoai_pham_vi"

    def __str__(self) -> str:
        return self.value


@dataclass(frozen=True)
class IntentMeta:
    code: str
    name_vi: str
    group: str
    description: str
    target_samples_count: int


INTENT_GROUP_LABELS = {
    "product_search": "Tìm kiếm sản phẩm",
    "fallback": "Ngoài phạm vi",
}


def _intent(code: str, name_vi: str, group: str, description: str,
            target_samples_count: int) -> IntentMeta:
    return IntentMeta(code, name_vi, group, description, target_samples_count)


INTENT_METADATA: dict[str, IntentMeta] = {
    "tim_kiem_san_pham": _intent(
        "tim_kiem_san_pham",
        "Tìm kiếm sản phẩm",
        "product_search",
        "Truy vấn tìm kiếm phụ kiện theo nhu cầu, tính năng, thông số kỹ thuật và giá để lọc DB",
        150,
    ),
    "ngoai_pham_vi": _intent(
        "ngoai_pham_vi",
        "Ngoài phạm vi",
        "fallback",
        "Truy vấn không liên quan đến tìm sản phẩm trong DB (hỏi đáp, đơn hàng, xã giao, câu hỏi ngoài lề)",
        100,
    ),
}


ALL_INTENTS = [item.value for item in IntentEnum]
INTENT_GROUPS = {
    group: [code for code, meta in INTENT_METADATA.items() if meta.group == group]
    for group in INTENT_GROUP_LABELS
}
INTENT_LABELS = {code: meta.name_vi for code, meta in INTENT_METADATA.items()}
INTENT_CODES = {"tim_kiem_san_pham": "TK", "ngoai_pham_vi": "NV"}

assert set(INTENT_METADATA) == set(ALL_INTENTS)
assert all(meta.code == code for code, meta in INTENT_METADATA.items())
