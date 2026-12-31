"""Đối chiếu Precision@5 của k-NN và phương pháp xếp theo khoảng cách giá."""

from src.algorithms.knn.model import SimilarProductsRecommender
from src.core.config import ROOT_DIR
from src.services.training import _load_products_df

K = 5


def relevant(a, b) -> bool:
    if a.connectivity != b.connectivity:
        return False
    if a.category == "Chuột":
        return abs(a.weight_g - b.weight_g) <= 10
    if a.category == "Bàn phím":
        return a.layout == b.layout
    return a.headphone_type == b.headphone_type


def evaluate() -> None:
    data, _ = _load_products_df(ROOT_DIR / "data")
    model = SimilarProductsRecommender().fit(data.copy())
    count = hits = baseline = 0
    for category in ("Chuột", "Bàn phím", "Tai nghe"):
        items = {str(p.product_id): p for p in data[data.category == category].itertuples()}
        queries = correct = price_hits = 0
        for pid, product in items.items():
            others = [p for key, p in items.items() if key != pid]
            if sum(relevant(product, p) for p in others) < K:
                continue
            nearest = model.recommend(pid, top_n=K)
            by_price = sorted(others, key=lambda p: (abs(p.price - product.price), p.product_id))
            correct += sum(relevant(product, items[str(r["product_id"])]) for r in nearest)
            price_hits += sum(relevant(product, p) for p in by_price[:K])
            queries += 1
        if queries:
            print(f"{category}: {queries} truy vấn, Precision@{K} = {correct / (K * queries):.3f}.")
        count += K * queries
        hits += correct
        baseline += price_hits
    if not count:
        raise ValueError("Thiếu sản phẩm đủ điều kiện đối chiếu.")
    print(f"k-NN: {hits}/{count} = {hits / count:.3f}")
    print(f"Giá gần nhất: {baseline}/{count} = {baseline / count:.3f}")


if __name__ == "__main__":
    evaluate()
