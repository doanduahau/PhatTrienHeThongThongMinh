"""Offline leave-one-out ablation for the personalized recommender.

Run from ml-service: python -m scripts.evaluate_personalized_ablation
No model artifacts or source CSVs are changed.
"""
from __future__ import annotations

import argparse
import numpy as np
import pandas as pd

from src.algorithms.cosine_kmeans.model import PersonalizedRecommender
from src.core.config import DATA_DIR
from src.services.data_sync import KMEANS_CSV
from src.services.training import _load_products_df


def evaluate(seed: int, clusters: int) -> None:
    products, _ = _load_products_df(DATA_DIR)
    products["product_id"] = products["product_id"].astype(str)
    views = pd.read_csv(DATA_DIR / KMEANS_CSV, dtype={"user_id": str, "product_id": str})
    views = views[views["interaction_type"].str.lower().eq("view")]
    views = views[views["product_id"].isin(products["product_id"])].copy()
    views = views.reset_index(drop=True)

    rng = np.random.default_rng(seed)
    held_pairs: dict[str, str] = {}
    held_rows: list[int] = []
    for uid, group in views.groupby("user_id", sort=True):
        ids = sorted(group["product_id"].unique())
        if len(ids) < 2:
            continue
        target = str(rng.choice(ids))
        held_pairs[uid] = target
        held_rows.extend(group.index[group["product_id"].eq(target)].tolist())
    train = views.drop(index=held_rows)
    if not held_pairs:
        raise ValueError("No users with at least two distinct viewed products.")
    seen = train.groupby("user_id")["product_id"].agg(set).to_dict()

    model = PersonalizedRecommender(n_clusters=clusters, random_state=seed).fit(products, train)

    def hit_counts() -> tuple[int, int]:
        h5 = h10 = 0
        for uid, target in held_pairs.items():
            # Keep the actual model's candidate selection; exclude training interactions.
            ranks = model.recommend(uid, top_n=len(products))
            unseen = [
                str(row["product_id"]) for row in ranks
                if str(row["product_id"]) not in seen[uid]
            ]
            h5 += target in unseen[:5]
            h10 += target in unseen[:10]
        return h5, h10

    full = hit_counts()
    # The lists trigger the +0.05 score; clearing only them preserves all other logic.
    model.cluster_popular_items = {}
    for bundle in model.category_models.values():
        bundle["cluster_popular_items"] = {}
    no_bonus = hit_counts()
    n = len(held_pairs)
    print(f"seed={seed}, K={clusters}, users={n}, train_rows={len(train)}")
    print("variant, hits@5, HitRate@5, hits@10, HitRate@10")
    for name, (h5, h10) in (("full", full), ("no_cluster_bonus", no_bonus)):
        print(f"{name}, {h5}, {h5/n:.4f}, {h10}, {h10/n:.4f}")
    print(f"Difference (full - no bonus): @5={(full[0]-no_bonus[0])/n:.4f}, "
          f"@10={(full[1]-no_bonus[1])/n:.4f}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--clusters", type=int, default=4)
    args = parser.parse_args()
    evaluate(args.seed, args.clusters)
