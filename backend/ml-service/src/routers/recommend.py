"""Router HTTP cho các khối gợi ý."""

from __future__ import annotations

import logging
import time

from fastapi import APIRouter, HTTPException

from src.model_store import ModelNotReady, store
from src.schemas import (
    BundleRequest,
    PersonalizedRequest,
    RecommendResponse,
    ScoredItem,
    SimilarRequest,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/recommend", tags=["recommend"])
_bundles_refreshed_at = 0.0
_BUNDLES_TTL_SECONDS = 10.0


def _version_of(model_key: str) -> str | None:
    for info in store.info():
        if info["key"] == model_key:
            manifest = info.get("manifest") or {}
            return manifest.get("version") or info.get("modified_at")
    return None


@router.post("/similar", response_model=RecommendResponse)
def recommend_similar(payload: SimilarRequest) -> RecommendResponse:
    try:
        recommender = store.get("similar")
    except ModelNotReady as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    if str(payload.product_id) not in recommender.id_to_index:
        try:
            recommender.fit_from_db()
        except Exception:  # noqa: BLE001
            pass

    try:
        raw = recommender.recommend(
            payload.product_id,
            top_n=payload.top_n,
            same_category_only=payload.same_category_only,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    items = [
        ScoredItem(product_id=str(row["product_id"]), score=float(row["similarity_score"]))
        for row in raw
    ]
    return RecommendResponse(
        model="cosine_similarity",
        version=_version_of("similar"),
        items=items,
    )


@router.post("/bundles", response_model=RecommendResponse)
def recommend_bundles(payload: BundleRequest) -> RecommendResponse:
    global _bundles_refreshed_at
    try:
        recommender = store.get("bundles")
    except ModelNotReady as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    now = time.monotonic()
    if now - _bundles_refreshed_at >= _BUNDLES_TTL_SECONDS:
        try:
            recommender.fit_from_db()
            _bundles_refreshed_at = now
        except Exception:  # noqa: BLE001
            pass

    raw = recommender.recommend(payload.product_ids, top_n=payload.top_n)
    items = [
        ScoredItem(
            product_id=str(row["product_id"]),
            score=float(row["confidence"]),
            confidence=float(row["confidence"]),
            lift=float(row["lift"]),
            support=float(row["support"]),
        )
        for row in raw
    ]
    return RecommendResponse(
        model="fp_growth",
        version=_version_of("bundles"),
        items=items,
    )


@router.post("/personalized", response_model=RecommendResponse)
def recommend_personalized(payload: PersonalizedRequest) -> RecommendResponse:
    try:
        recommender = store.get("personalized")
    except ModelNotReady as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    user_id = str(payload.user_id)
    live_interactions = None
    try:
        from src.db.repository import fetch_user_interactions

        df = fetch_user_interactions(user_id=user_id)
        if not df.empty:
            live_interactions = df
    except Exception:  # noqa: BLE001
        live_interactions = None

    has_live = live_interactions is not None and recommender.build_user_profile(live_interactions) is not None
    # Người dùng mới chưa có tương tác nào: backend tự fallback sang bảng xếp hạng phổ biến.
    if not has_live and user_id not in recommender.user_profiles:
        return RecommendResponse(
            model="cosine_kmeans",
            version=_version_of("personalized"),
            cold_start=True,
            items=[],
        )

    raw = recommender.recommend(
        user_id,
        top_n=payload.top_n,
        category_slugs=payload.category_slugs,
        user_interactions=live_interactions,
    )
    items = [
        ScoredItem(product_id=str(row["product_id"]), score=float(row["match_score"]))
        for row in raw
    ]
    return RecommendResponse(
        model="cosine_kmeans",
        version=_version_of("personalized"),
        items=items,
    )
