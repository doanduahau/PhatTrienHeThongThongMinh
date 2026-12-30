"""Đồng bộ dữ liệu sạch từ PostgreSQL + cấu hình biên tập (ml_curation.json) sang 5 tệp CSV.

Kiến trúc nguồn sự thật duy nhất (Single CSV source of truth):
    PostgreSQL (dữ liệu sạch) + data/ml_curation.json -> 5 tệp CSV trong data/ -> 5 script train_*.py (--source csv)
"""

from __future__ import annotations

import hashlib
import json
import logging
import math
import os
import re
from pathlib import Path
from typing import Any, Callable

import pandas as pd

from src.core.config import DATA_DIR
from src.services.curation import CurationStore, curation_store

logger = logging.getLogger(__name__)

FEATURED_CSV = "DecisionTree_SanPhamNoiBat.csv"
PRODUCTS_DIR = "products"
FP_GROWTH_CSV = "FPGrowth_ThuongMuaKem.csv"
KMEANS_CSV = "CosineKMeans_GoiYChoBan.csv"
SEARCH_CSV = "NaiveBayesRegex_TimKiemThongMinh.csv"
SVM_CSV = SEARCH_CSV
ORDER_ITEM_COLUMNS = ["order_id", "product_id"]


def _has_database_url() -> bool:
    return bool(os.getenv("DATABASE_URL", "").strip())


def _write_csv_atomic(df: pd.DataFrame, target: Path) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp = target.with_name(f".{target.name}.{os.getpid()}.tmp")
    df.to_csv(tmp, index=False, encoding="utf-8")
    os.replace(tmp, target)


def _fetch_clean_order_items_df() -> pd.DataFrame:
    """Đọc order_items sạch: chỉ đơn hàng chưa hủy và sản phẩm đang bán (is_active)."""
    from src.db.config import get_cursor

    sql = """
        SELECT oi.order_id, oi.product_id
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        JOIN products p ON p.id = oi.product_id
        WHERE p.is_active
          AND COALESCE(LOWER(o.status::text), '') NOT IN ('cancelled', 'canceled')
        ORDER BY oi.order_id, oi.product_id;
    """
    with get_cursor(commit=False) as cur:
        cur.execute(sql)
        rows = cur.fetchall()
    if not rows:
        return pd.DataFrame(columns=ORDER_ITEM_COLUMNS)
    return pd.DataFrame(
        [{"order_id": str(oid), "product_id": str(pid)} for oid, pid in rows],
        columns=ORDER_ITEM_COLUMNS,
    )


def _fetch_clean_user_interactions_df() -> pd.DataFrame:
    """Đọc tương tác người dùng sạch (chỉ sản phẩm is_active)."""
    from src.db.config import get_cursor

    sql = """
        SELECT pv.user_id, pv.product_id, 'view' AS interaction_type, LEAST(pv.view_count, 3)::float AS weight
        FROM product_views pv
        JOIN products p ON p.id = pv.product_id
        WHERE p.is_active;
    """
    with get_cursor(commit=False) as cur:
        cur.execute(sql)
        rows = cur.fetchall()
    if not rows:
        return pd.DataFrame(columns=["user_id", "product_id", "interaction_type", "weight"])
    return pd.DataFrame(
        [
            {
                "user_id": str(u),
                "product_id": str(p),
                "interaction_type": str(itype),
                "weight": float(w),
            }
            for u, p, itype, w in rows
        ],
        columns=["user_id", "product_id", "interaction_type", "weight"],
    )


def _compute_featured_labels(
    df: pd.DataFrame,
    min_rating: float,
    min_sold: int,
    overrides: dict[str, bool],
) -> pd.Series:
    rating = pd.to_numeric(df["rating"], errors="coerce").fillna(0.0)
    rating_count = pd.to_numeric(df["rating_count"], errors="coerce").fillna(0.0)
    positive_ratio = pd.to_numeric(df["positive_ratio"], errors="coerce").fillna(0.0)
    sold_count = pd.to_numeric(df["sold_count"], errors="coerce").fillna(0.0)

    labels = (
        (rating >= min_rating)
        & (positive_ratio >= 0.75)
        & ((rating_count >= 3) | (sold_count >= min_sold))
    ).astype(int)

    if "product_id" in df.columns and overrides:
        pids = df["product_id"].astype(str)
        for pid, is_featured in overrides.items():
            mask = pids == pid
            if mask.any():
                labels = labels.where(~mask, 1 if is_featured else 0)

    return labels.astype(int)


def _sync_featured_csv(data_dir: Path, curation: dict[str, Any], use_db: bool) -> dict[str, Any]:
    csv_path = data_dir / FEATURED_CSV
    rules = curation.get("featured_rules") or {}
    min_rating = float(rules.get("min_rating", 4.2))
    min_sold = int(rules.get("min_sold_count", 3))
    overrides: dict[str, bool] = {str(k): bool(v) for k, v in (rules.get("overrides") or {}).items()}

    if use_db:
        from src.db.repository import fetch_featured_products_df

        df = fetch_featured_products_df()
    else:
        if not csv_path.is_file():
            raise FileNotFoundError(f"Thiếu CSV sản phẩm nổi bật: {csv_path.name}")
        df = pd.read_csv(csv_path)

    if df.empty:
        raise ValueError("Không có sản phẩm để đồng bộ dữ liệu nổi bật.")

    labels = _compute_featured_labels(df, min_rating, min_sold, overrides)
    if labels.nunique() < 2:
        raise ValueError("Cần đủ nhãn Nổi bật (1) và Bình thường (0) để đồng bộ dữ liệu nổi bật.")

    _write_csv_atomic(df.assign(featured_label=labels), csv_path)
    return {"synced": True, "source": "db" if use_db else "csv", "rows": int(len(df))}


def _slug_to_camel(slug: str) -> str:
    parts = [p for p in re.split(r"[-_\s]+", str(slug or "").strip()) if p]
    return "".join(p.capitalize() for p in parts) or "Khac"


def _is_all_empty_series(series: pd.Series) -> bool:
    if series.empty:
        return True
    non_null = series.dropna()
    if non_null.empty:
        return True
    return bool((non_null.astype(str).str.strip() == "").all())


def _write_category_csvs(
    df: pd.DataFrame,
    target_dir: Path,
    category_slugs: pd.Series,
) -> list[Path]:
    """Tách DataFrame theo danh mục thành nhiều CSV, loại bỏ cột rỗng hoàn toàn theo từng danh mục."""
    target_dir.mkdir(parents=True, exist_ok=True)
    written: list[Path] = []
    slug_series = category_slugs.reindex(df.index).fillna("").astype(str).str.strip()
    work_df = df.assign(_group_slug=slug_series.where(slug_series != "", "khac"))

    for slug, cat_df in work_df.groupby("_group_slug", sort=False):
        clean_df = cat_df.drop(columns=["_group_slug"], errors="ignore")
        keep_cols = [col for col in clean_df.columns if not _is_all_empty_series(clean_df[col])]
        if str(slug) == "soundcard":
            excluded = {"connectivity", "headphone_type", "has_mic", "has_anc"}
            keep_cols = [col for col in keep_cols if col not in excluded]
        target = target_dir / f"{_slug_to_camel(str(slug))}.csv"
        _write_csv_atomic(clean_df[keep_cols], target)
        written.append(target)

    written_names = {p.name for p in written}
    for existing in target_dir.glob("*.csv"):
        if existing.name not in written_names:
            existing.unlink()
    return written


def _count_products_rows(products_dir: Path) -> int:
    csv_files = sorted(products_dir.glob("*.csv")) if products_dir.is_dir() else []
    if csv_files:
        return int(sum(len(pd.read_csv(p)) for p in csv_files))
    return 0


def _sync_products_csv(data_dir: Path, use_db: bool) -> dict[str, Any]:
    """Đồng bộ bảng sản phẩm dùng chung ra data/products/<CategoryCamel>.csv."""
    products_dir = data_dir / PRODUCTS_DIR
    if not use_db:
        rows = _count_products_rows(products_dir)
        return {"synced": False, "source": "csv", "rows": rows}

    from src.db.repository import fetch_master_products_df

    df = fetch_master_products_df()
    if df.empty:
        raise ValueError("Không có sản phẩm đang bán để đồng bộ từ DB.")

    switch_col = df["mouse_switch"].fillna("")
    kb_switch = df["keyboard_switch"].fillna("")
    combined_switch = switch_col.where(switch_col.astype(str).str.strip() != "", kb_switch)
    category_slugs = (
        df["category_slug"]
        if "category_slug" in df.columns
        else pd.Series([""] * len(df), index=df.index)
    )

    out = pd.DataFrame(
        {
            "product_id": df["product_id"].astype(str),
            "name": df["name"].fillna(""),
            "category": df["category_name"].fillna(""),
            "brand": df["brand"].fillna(""),
            "price": df["price"],
            "color": df["color"].fillna(""),
            "connectivity": df["connectivity"].fillna(""),
            "hand_orientation": df["hand_orientation"].fillna(""),
            "switch": combined_switch,
            "sensor": df["sensor"].fillna(""),
            "layout": df["layout"].fillna(""),
            "weight_g": df["weight_g"],
            "polling_rate_hz": df["polling_rate_hz"],
            "has_rapid_trigger": df["has_rapid_trigger"] if "has_rapid_trigger" in df.columns else None,
            "has_hotswap": df["has_hotswap"] if "has_hotswap" in df.columns else None,
            "support_macos": df["support_macos"] if "support_macos" in df.columns else None,
            "headphone_type": df["headphone_type"].fillna("") if "headphone_type" in df.columns else "",
            "has_mic": df["has_mic"] if "has_mic" in df.columns else None,
            "has_anc": df["has_anc"] if "has_anc" in df.columns else None,
            "pad_type": df["pad_type"].fillna("") if "pad_type" in df.columns else "",
            "mouse_control": df["mouse_control"].fillna("") if "mouse_control" in df.columns else "",
            "speed": df["speed"].fillna("") if "speed" in df.columns else "",
            "size": df["size"].fillna("") if "size" in df.columns else "",
            "max_load_kg": df["max_load_kg"] if "max_load_kg" in df.columns else None,
        }
    )
    written = _write_category_csvs(out, products_dir, category_slugs)
    return {"synced": True, "source": "db", "rows": int(len(out)), "files": len(written)}


def _sync_fp_growth_csv(data_dir: Path, curation: dict[str, Any], use_db: bool) -> dict[str, Any]:
    csv_path = data_dir / FP_GROWTH_CSV
    if use_db:
        base_df = _fetch_clean_order_items_df()
    elif csv_path.is_file():
        existing = pd.read_csv(csv_path, dtype=str, usecols=ORDER_ITEM_COLUMNS)
        base_df = existing.loc[~existing["order_id"].str.startswith("curation_", na=False), ORDER_ITEM_COLUMNS]
    else:
        base_df = pd.DataFrame(columns=ORDER_ITEM_COLUMNS)

    bundle_samples = curation.get("bundle_samples") or []
    curation_rows: list[dict[str, str]] = []
    base_order_count = int(base_df["order_id"].nunique()) if not base_df.empty else 0
    # Lặp lại nhẹ để mẫu admin biên tập luôn đạt ngưỡng min_support=0.01 khi tập đơn hàng lớn.
    repeat = min(5, max(1, math.ceil(base_order_count * 0.015))) if base_order_count > 0 else 1

    for sample in bundle_samples:
        sid = str(sample.get("id", "")).strip() or "sample"
        main_pid = str(sample.get("main_product_id", "")).strip()
        companions = [str(c).strip() for c in (sample.get("companion_product_ids") or []) if str(c).strip()]
        if not main_pid or not companions:
            continue
        items = [main_pid, *[c for c in companions if c != main_pid]]
        for idx in range(repeat):
            oid = f"curation_{sid}_{idx}"
            for pid in items:
                curation_rows.append({"order_id": oid, "product_id": pid})

    if curation_rows:
        curation_df = pd.DataFrame(curation_rows, columns=ORDER_ITEM_COLUMNS)
        combined = pd.concat([base_df, curation_df], ignore_index=True)
    else:
        combined = base_df

    _write_csv_atomic(combined, csv_path)
    return {"synced": True, "source": "db" if use_db else "csv", "rows": int(len(combined))}


def _sync_kmeans_csv(data_dir: Path, use_db: bool) -> dict[str, Any]:
    csv_path = data_dir / KMEANS_CSV
    if not use_db:
        rows = len(pd.read_csv(csv_path)) if csv_path.is_file() else 0
        return {"synced": False, "source": "csv", "rows": int(rows)}

    inter_df = _fetch_clean_user_interactions_df()

    _write_csv_atomic(inter_df, csv_path)
    return {"synced": True, "source": "db", "rows": int(len(inter_df))}


def _search_samples_table(cur: Any) -> str | None:
    cur.execute("SELECT to_regclass('public.search_samples'), to_regclass('public.\"SearchSample\"');")
    tbl_snake, tbl_pascal = cur.fetchone()
    if tbl_snake:
        return "public.search_samples"
    if tbl_pascal:
        return 'public."SearchSample"'
    return None


def _fetch_search_samples_df() -> pd.DataFrame:
    """Đọc bảng search_samples từ PostgreSQL."""
    from src.db.config import get_cursor

    with get_cursor(commit=False) as cur:
        table_sql = _search_samples_table(cur)
        if not table_sql:
            raise ValueError("Không tìm thấy bảng mẫu tìm kiếm trong DB.")
        cur.execute(f"SELECT text, intent FROM {table_sql} ORDER BY id;")
        rows = cur.fetchall()
    if not rows:
        return pd.DataFrame(columns=["text", "intent"])
    return pd.DataFrame(
        [{"text": str(t).strip(), "intent": str(i).strip()} for t, i in rows if t and i],
        columns=["text", "intent"],
    )


def _sync_search_csv(data_dir: Path, use_db: bool) -> dict[str, Any]:
    csv_path = data_dir / SEARCH_CSV
    if use_db:
        db_df = _fetch_search_samples_df()
        if db_df.empty:
            raise ValueError("Không có mẫu tìm kiếm để đồng bộ từ DB.")
        db_df = db_df.drop_duplicates(subset=["text"], keep="last")
        _write_csv_atomic(db_df, csv_path)
        return {"synced": True, "source": "db", "rows": int(len(db_df))}

    rows = len(pd.read_csv(csv_path)) if csv_path.is_file() else 0
    return {"synced": False, "source": "csv", "rows": int(rows)}


def _sync_dataset(
    name: str,
    source: str,
    sync: Callable[[], dict[str, Any]],
) -> dict[str, Any]:
    try:
        return sync()
    except Exception as exc:  # noqa: BLE001 - báo lỗi riêng để các bộ dữ liệu còn lại vẫn được đồng bộ
        error = str(exc) or type(exc).__name__
        logger.warning("Không đồng bộ được %s từ %s: %s", name, source, error)
        return {"synced": False, "source": source, "rows": 0, "error": error}


def sync_db_to_csv(
    data_dir: Path = DATA_DIR,
    store: CurationStore = curation_store,
) -> dict[str, Any]:
    """Xuất dữ liệu sạch từ PostgreSQL (nếu có) + gộp ml_curation.json vào 5 file CSV trong data/."""
    use_db = _has_database_url()
    source = "db" if use_db else "csv"
    curation = store.get_curation()
    datasets = {
        "featured": lambda: _sync_featured_csv(data_dir, curation, use_db),
        "products": lambda: _sync_products_csv(data_dir, use_db),
        "bundles": lambda: _sync_fp_growth_csv(data_dir, curation, use_db),
        "personalized": lambda: _sync_kmeans_csv(data_dir, use_db),
        "search": lambda: _sync_search_csv(data_dir, use_db),
    }
    summary = {name: _sync_dataset(name, source, sync) for name, sync in datasets.items()}
    summary["database_configured"] = use_db
    logger.info("Đồng bộ dữ liệu sang CSV hoàn tất: %s", summary)
    return summary


def _fetch_db_fingerprint_payload() -> dict[str, Any] | None:
    if not _has_database_url():
        return None
    from src.db.config import get_cursor

    try:
        with get_cursor(commit=False) as cur:
            tables = {
                table: "to_jsonb(r)"
                for table in ("products", "categories", "brands", "mice", "keyboards", "headphones", "mousepads", "setups")
            }
            tables.update({
                "ratings": "jsonb_build_array(r.id, r.product_id, r.score)",
                "product_views": "jsonb_build_array(r.id, r.user_id, r.product_id, r.view_count)",
                "orders": "jsonb_build_array(r.id, r.status)",
                "order_items": "jsonb_build_array(r.id, r.order_id, r.product_id, r.quantity)",
            })
            search_table = _search_samples_table(cur)
            if search_table:
                tables[search_table] = "jsonb_build_array(r.id, r.text, r.intent)"

            # Hash ordered rows in one PostgreSQL snapshot, returning only table digests.
            queries = [
                f"SELECT %s, md5(COALESCE(string_agg(md5(({row_data})::text), '' ORDER BY r.id), '')) FROM {table} r"
                for table, row_data in tables.items()
            ]
            cur.execute("\nUNION ALL\n".join(queries), tuple(tables))
            return dict(cur.fetchall())
    except Exception as exc:  # noqa: BLE001
        raise RuntimeError(f"Không tính được DB fingerprint: {exc}") from exc


def compute_data_fingerprint(store: CurationStore = curation_store) -> str:
    """Tính chữ ký từ nội dung trong DB và dữ liệu biên tập."""
    payload = {
        "curation": store.get_curation(),
        "db": _fetch_db_fingerprint_payload(),
    }
    raw = json.dumps(payload, sort_keys=True, ensure_ascii=False, default=str).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()
