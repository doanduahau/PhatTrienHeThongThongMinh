"""Audit CSV identities, product content, references and normalized search samples.

Run from any directory with Python (standard library only).
"""

from __future__ import annotations

import argparse
from collections import Counter, defaultdict
import csv
import json
from pathlib import Path
import sys
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src/algorithms/nb_regex"))
from text_utils import normalize_for_model


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        rows = list(reader)
    if any(None in row or None in row.values() for row in rows):
        raise ValueError(f"Malformed CSV: {path}")
    return rows


def normalized(value: str) -> str:
    return " ".join(unicodedata.normalize("NFKC", value).casefold().split())


def audit(data_dir: Path) -> dict:
    errors = []
    catalog = {}
    category_reports = []
    for path in sorted((data_dir / "products").glob("*.csv")):
        rows = read_csv(path)
        identities = defaultdict(list)
        for row in rows:
            pid = row["product_id"]
            if pid in catalog:
                errors.append(f"Repeated product_id: {pid}")
            catalog[pid] = row
            key = tuple(sorted((k, normalized(v)) for k, v in row.items() if k not in {"product_id", "price"}))
            identities[key].append(pid)
            if not all(row.get(k, "").strip() for k in ("product_id", "name", "brand", "category")):
                errors.append(f"Missing product identity: {path.name} #{pid}")
            if float(row["price"]) <= 0:
                errors.append(f"Invalid product price: {pid}")
        duplicates = [ids for ids in identities.values() if len(ids) > 1]
        category_reports.append({"file": path.name, "rows": len(rows), "unique_content": len(identities),
                                 "duplicate_ids": duplicates})
        if duplicates:
            errors.append(f"Repeated product content in {path.name}: {len(duplicates)} groups")
    if not catalog:
        errors.append("Empty product catalog")

    datasets = {}
    definitions = {
        "DecisionTree_SanPhamNoiBat.csv": ("product_id",),
        "CosineKMeans_GoiYChoBan.csv": ("user_id", "product_id", "interaction_type"),
        "FPGrowth_ThuongMuaKem.csv": ("order_id", "product_id"),
    }
    for filename, keys in definitions.items():
        rows = read_csv(data_dir / filename)
        counts = Counter(tuple(row[k] for k in keys) for row in rows)
        repeated = sum(count - 1 for count in counts.values())
        missing = sorted({row["product_id"] for row in rows} - catalog.keys())
        datasets[filename] = {"rows": len(rows), "duplicate_keys": repeated, "unknown_products": missing}
        if repeated or missing:
            errors.append(f"Invalid keys/references in {filename}")
        if filename.startswith("DecisionTree"):
            featured_ids = {row["product_id"] for row in rows}
            if featured_ids != catalog.keys():
                errors.append("Featured and master catalog product IDs differ")
            for row in rows:
                product = catalog.get(row["product_id"])
                if product and any(normalized(product[k]) != normalized(row[k]) for k in ("name", "brand")):
                    errors.append(f"Featured identity mismatch: {row['product_id']}")
                if product and float(product["price"]) != float(row["price"]):
                    errors.append(f"Featured price mismatch: {row['product_id']}")

    search = read_csv(data_dir / "NaiveBayesRegex_TimKiemThongMinh.csv")
    queries = defaultdict(list)
    for row in search:
        key = normalize_for_model(row["text"])
        queries[key].append(row["intent"])
        if not key or row["intent"] not in {"tim_kiem_san_pham", "ngoai_pham_vi"} or len(row["text"]) > 300:
            errors.append(f"Invalid search sample: {row['text']}")
    duplicates = sum(len(labels) - 1 for labels in queries.values())
    conflicts = [key for key, labels in queries.items() if len(set(labels)) > 1]
    benchmark = read_csv(ROOT / "src/services/intent_checks.csv")
    overlap = sorted(set(queries) & {normalize_for_model(row["text"]) for row in benchmark})
    if duplicates or conflicts:
        errors.append("Duplicate/conflicting normalized search samples")
    if overlap:
        errors.append(f"Training/benchmark overlap: {len(overlap)} samples")
    return {"products": len(catalog), "categories": category_reports, "datasets": datasets,
            "search": {"rows": len(search), "labels": dict(Counter(row["intent"] for row in search)),
                       "normalized_duplicates": duplicates, "conflicts": conflicts, "benchmark_overlap": overlap},
            "errors": errors}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", type=Path, default=ROOT / "data")
    parser.add_argument("--output", type=Path, help="Optional JSON audit report")
    args = parser.parse_args()
    result = audit(args.data_dir)
    payload = json.dumps(result, ensure_ascii=False, indent=2)
    if args.output:
        args.output.write_text(payload + "\n", encoding="utf-8")
    print(payload)
    raise SystemExit(bool(result["errors"]))


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    main()
