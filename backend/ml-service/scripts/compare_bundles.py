"""Tái lập thí nghiệm G304 và G640 trong bộ nhớ từ tệp giao dịch ban đầu."""

import csv
from pathlib import Path

from src.algorithms.fp_growth.model import FPGrowthRecommender
from src.services.data_sync import FP_GROWTH_CSV
from src.core.config import ROOT_DIR


def compare(orders: Path, product: str, companion: str, additions: int) -> None:
    baskets: dict[str, list[str]] = {}
    with orders.open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            baskets.setdefault(row["order_id"], []).append(row["product_id"])

    transactions = list(baskets.values())
    for extra in (0, additions):
        sample = transactions + [[product, companion] for _ in range(extra)]
        model = FPGrowthRecommender(min_support=0.01, min_confidence=0.1, min_lift=1.0)
        model.fit_transactions(sample)
        results = model.recommend(product, top_n=8)
        match = next((item for item in results if item["product_id"] == companion), None)
        print(f"{len(sample)} đơn, {len(model.rules)} luật. Gợi ý cho mã {product}: {match or 'chưa có cặp cần kiểm tra'}")


if __name__ == "__main__":
    compare(ROOT_DIR / "data" / FP_GROWTH_CSV, "9", "388", 8)
