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
from typing import Any

import pandas as pd

from src.core.config import DATA_DIR
from src.services.curation import CurationStore, curation_store

logger = logging.getLogger(__name__)

FEATURED_CSV = "DecisionTree_SanPhamNoiBat.csv"
PRODUCTS_DIR = "products"
FP_GROWTH_CSV = "FPGrowth_ThuongMuaKem.csv"
KMEANS_CSV = "CosineKMeans_GoiYChoBan.csv"
SVM_CSV = "NaiveBayesRegex_TimKiemThongMinh.csv"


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
        return pd.DataFrame(columns=["order_id", "product_id"])
    return pd.DataFrame(
        [{"order_id": str(oid), "product_id": str(pid)} for oid, pid in rows],
        columns=["order_id", "product_id"],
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

    df: pd.DataFrame | None = None
    source_used = "csv"
    if use_db:
        try:
            from src.db.repository import fetch_featured_products_df

            fetched = fetch_featured_products_df()
            if not fetched.empty:
                db_labels = _compute_featured_labels(fetched, min_rating, min_sold, overrides)
                if db_labels.nunique() >= 2:
                    df = fetched
                    source_used = "db"
                else:
                    logger.warning(
                        "Dữ liệu featured từ DB chưa đủ 2 nhãn (0 và 1), giữ lại %s hiện có.",
                        FEATURED_CSV,
                    )
        except Exception as exc:  # noqa: BLE001 - fallback sang CSV hiện có nếu DB tạm lỗi
            logger.warning("Không đọc được bảng featured từ DB (%s), giữ CSV hiện có.", exc)

    if df is None:
        if not csv_path.is_file():
            return {"synced": False, "source": "none", "rows": 0}
        df = pd.read_csv(csv_path)

    if df.empty:
        return {"synced": False, "source": source_used, "rows": 0}

    df["featured_label"] = _compute_featured_labels(df, min_rating, min_sold, overrides)
    _write_csv_atomic(df, csv_path)
    return {"synced": True, "source": source_used, "rows": int(len(df))}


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

    try:
        from src.db.repository import fetch_master_products_df

        df = fetch_master_products_df()
        if df.empty:
            rows = _count_products_rows(products_dir)
            return {"synced": False, "source": "db_empty", "rows": rows}
    except Exception as exc:  # noqa: BLE001
        logger.warning("Không đồng bộ được sản phẩm từ DB sang %s: %s", PRODUCTS_DIR, exc)
        rows = _count_products_rows(products_dir)
        return {"synced": False, "source": "csv_fallback", "rows": rows}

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
    base_df = pd.DataFrame(columns=["order_id", "product_id"])
    source_used = "csv"

    if use_db:
        try:
            db_df = _fetch_clean_order_items_df()
            if not db_df.empty:
                base_df = db_df
                source_used = "db"
        except Exception as exc:  # noqa: BLE001
            logger.warning("Không đọc được order_items từ DB (%s), giữ CSV hiện có.", exc)

    if base_df.empty and csv_path.is_file():
        existing = pd.read_csv(csv_path)
        if not existing.empty and {"order_id", "product_id"}.issubset(existing.columns):
            existing["order_id"] = existing["order_id"].astype(str)
            existing["product_id"] = existing["product_id"].astype(str)
            base_df = existing[~existing["order_id"].str.startswith("curation_")][["order_id", "product_id"]]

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
        curation_df = pd.DataFrame(curation_rows, columns=["order_id", "product_id"])
        combined = pd.concat([base_df, curation_df], ignore_index=True)
    else:
        combined = base_df

    if not combined.empty:
        _write_csv_atomic(combined, csv_path)
        return {"synced": True, "source": source_used, "rows": int(len(combined))}
    return {"synced": False, "source": source_used, "rows": 0}


def _sync_kmeans_csv(data_dir: Path, use_db: bool) -> dict[str, Any]:
    csv_path = data_dir / KMEANS_CSV
    if not use_db:
        rows = len(pd.read_csv(csv_path)) if csv_path.is_file() else 0
        return {"synced": False, "source": "csv", "rows": int(rows)}

    try:
        inter_df = _fetch_clean_user_interactions_df()
    except Exception as exc:  # noqa: BLE001
        logger.warning("Không đọc được tương tác người dùng từ DB (%s), giữ CSV hiện có.", exc)
        return {"synced": False, "source": "csv_fallback", "rows": 0}

    if inter_df.empty:
        # Giữ CSV hiện có nếu DB chưa có lượt xem để K-Means không bị rỗng.
        rows = len(pd.read_csv(csv_path)) if csv_path.is_file() else 0
        return {"synced": False, "source": "csv_preserved", "rows": int(rows)}

    _write_csv_atomic(inter_df, csv_path)
    return {"synced": True, "source": "db", "rows": int(len(inter_df))}


def _fetch_search_samples_df() -> pd.DataFrame:
    """Đọc bảng search_samples từ PostgreSQL nếu tồn tại."""
    from src.db.config import get_cursor

    with get_cursor(commit=False) as cur:
        cur.execute("SELECT to_regclass('public.search_samples'), to_regclass('public.\"SearchSample\"');")
        tbl_snake, tbl_pascal = cur.fetchone()
        table_sql = "search_samples" if tbl_snake else ('"SearchSample"' if tbl_pascal else None)
        if not table_sql:
            return pd.DataFrame(columns=["text", "intent"])
        cur.execute(f"SELECT text, intent FROM {table_sql} ORDER BY id;")
        rows = cur.fetchall()
    if not rows:
        return pd.DataFrame(columns=["text", "intent"])
    return pd.DataFrame(
        [{"text": str(t).strip(), "intent": str(i).strip()} for t, i in rows if t and i],
        columns=["text", "intent"],
    )


def _sync_search_csv(data_dir: Path, use_db: bool) -> dict[str, Any]:
    csv_path = data_dir / SVM_CSV
    if use_db:
        try:
            db_df = _fetch_search_samples_df()
            if not db_df.empty:
                db_df = db_df.drop_duplicates(subset=["text"], keep="last").reset_index(drop=True)
                _write_csv_atomic(db_df, csv_path)
                return {"synced": True, "source": "db", "rows": int(len(db_df))}
        except Exception as exc:  # noqa: BLE001
            logger.warning("Không đọc được bảng search_samples từ DB (%s), giữ CSV hiện có.", exc)

    rows = len(pd.read_csv(csv_path)) if csv_path.is_file() else 0
    return {"synced": False, "source": "csv", "rows": int(rows)}


def sync_db_to_csv(
    data_dir: Path = DATA_DIR,
    store: CurationStore = curation_store,
) -> dict[str, Any]:
    """Xuất dữ liệu sạch từ PostgreSQL (nếu có) + gộp ml_curation.json vào 5 file CSV trong data/."""
    use_db = _has_database_url()
    curation = store.get_curation()
    summary = {
        "database_configured": use_db,
        "featured": _sync_featured_csv(data_dir, curation, use_db),
        "products": _sync_products_csv(data_dir, use_db),
        "bundles": _sync_fp_growth_csv(data_dir, curation, use_db),
        "personalized": _sync_kmeans_csv(data_dir, use_db),
        "search": _sync_search_csv(data_dir, use_db),
    }
    logger.info("Đồng bộ dữ liệu sang CSV hoàn tất: %s", summary)
    return summary


def _fetch_db_fingerprint_payload() -> dict[str, Any] | None:
    if not _has_database_url():
        return None
    try:
        from src.db.config import get_cursor

        with get_cursor(commit=False) as cur:
            cur.execute(
                """
                SELECT
                    (SELECT COUNT(*) FROM products WHERE is_active),
                    (SELECT MAX(updated_at) FROM products),
                    (SELECT COUNT(*) FROM orders WHERE COALESCE(LOWER(status::text), '') NOT IN ('cancelled', 'canceled')),
                    (SELECT MAX(created_at) FROM orders),
                    (SELECT COUNT(*) FROM ratings),
                    (SELECT COUNT(*) FROM product_views)
                """
            )
            p_cnt, p_max, o_cnt, o_max, r_cnt, pv_cnt = cur.fetchone()
            ss_cnt = 0
            cur.execute("SELECT to_regclass('public.search_samples'), to_regclass('public.\"SearchSample\"');")
            ss_snake, ss_pascal = cur.fetchone()
            ss_tbl = "search_samples" if ss_snake else ('"SearchSample"' if ss_pascal else None)
            if ss_tbl:
                cur.execute(f"SELECT COUNT(*) FROM {ss_tbl};")
                ss_cnt = cur.fetchone()[0]
        return {
            "products": int(p_cnt or 0),
            "products_updated": str(p_max or ""),
            "orders": int(o_cnt or 0),
            "orders_created": str(o_max or ""),
            "ratings": int(r_cnt or 0),
            "product_views": int(pv_cnt or 0),
            "search_samples": int(ss_cnt or 0),
        }
    except Exception as exc:  # noqa: BLE001
        logger.warning("Không tính được DB fingerprint: %s", exc)
        return None


def compute_data_fingerprint(store: CurationStore = curation_store) -> str:
    """Tính chữ ký dữ liệu (DB counts/timestamps + nội dung biên tập curation) để auto-learn nhận biết thay đổi."""
    payload = {
        "curation": store.get_curation(),
        "db": _fetch_db_fingerprint_payload(),
    }
    raw = json.dumps(payload, sort_keys=True, ensure_ascii=False, default=str).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()
