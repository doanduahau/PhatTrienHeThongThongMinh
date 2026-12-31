"""API quản trị nội bộ cho huấn luyện nền, tự động học và biên tập dữ liệu AI."""

from __future__ import annotations

from fastapi import APIRouter, Body, Depends, HTTPException, status

from src.services.curation import curation_store
from src.core.deps import require_internal_token
from src.services.model_store import store
from src.services.model_store import ModelNotReady
from src.schemas import (
    AdminStatusResponse,
    AutoLearnConfig,
    AutoLearnUpdateRequest,
    BundleSample,
    BundleSampleCreateRequest,
    CurationResponse,
    CurationUpdateRequest,
    DeleteResponse,
    FeaturedRules,
    FeaturedRulesUpdateRequest,
    TrainRequest,
    TrainStatusResponse,
)
from src.services.trainer import TrainingAlreadyRunningError, UnknownModelKeyError, trainer

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_internal_token)])


@router.get("/bundle-groups")
def get_bundle_groups() -> dict[str, list[list[str]]]:
    try:
        rules = store.get("bundles").rules
    except ModelNotReady as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    groups = dict.fromkeys(
        tuple(sorted(set(rule["antecedents"]) | set(rule["consequents"])))
        for rule in sorted(rules, key=lambda item: (item["support"], item["confidence"]), reverse=True)
    )
    return {"groups": [list(group) for group in groups if len(group) >= 2]}


def _latest_trained_at() -> str | None:
    timestamps: list[str] = []
    for info in store.info():
        manifest = info.get("manifest") or {}
        ts = manifest.get("trained_at") or info.get("modified_at")
        if isinstance(ts, str) and ts:
            timestamps.append(ts)
    return max(timestamps) if timestamps else None


@router.get("/status", response_model=AdminStatusResponse)
def get_admin_status() -> AdminStatusResponse:
    return AdminStatusResponse(
        online=True,
        last_trained_at=_latest_trained_at(),
        auto_learn=AutoLearnConfig(**curation_store.get_auto_learn()),
        training=TrainStatusResponse(**trainer.status()),
    )


@router.post("/train", response_model=TrainStatusResponse, status_code=status.HTTP_202_ACCEPTED)
def start_training(
    key: str | None = None,
    payload: TrainRequest | None = Body(default=None),
) -> TrainStatusResponse:
    target_key = key if key is not None else (payload.key if payload is not None else None)
    if target_key is not None:
        target_key = target_key.strip() or None
    try:
        snapshot = trainer.start(target_key)
    except UnknownModelKeyError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except TrainingAlreadyRunningError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    return TrainStatusResponse(**snapshot)


@router.get("/train/status", response_model=TrainStatusResponse)
def get_training_status() -> TrainStatusResponse:
    return TrainStatusResponse(**trainer.status())


@router.get("/auto-learn", response_model=AutoLearnConfig)
def get_auto_learn() -> AutoLearnConfig:
    return AutoLearnConfig(**curation_store.get_auto_learn())


@router.patch("/auto-learn", response_model=AutoLearnConfig)
def update_auto_learn(payload: AutoLearnUpdateRequest) -> AutoLearnConfig:
    try:
        updated = curation_store.update_auto_learn(
            enabled=payload.enabled,
            interval_hours=payload.interval_hours,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return AutoLearnConfig(**updated)


@router.get("/curation", response_model=CurationResponse)
def get_curation() -> CurationResponse:
    return CurationResponse(**curation_store.get_curation())


@router.patch("/curation", response_model=CurationResponse)
def patch_curation(payload: CurationUpdateRequest) -> CurationResponse:
    if payload.featured_rules is not None:
        try:
            curation_store.update_featured_rules(
                min_rating=payload.featured_rules.min_rating,
                min_sold_count=payload.featured_rules.min_sold_count,
                overrides=payload.featured_rules.overrides,
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
    return CurationResponse(**curation_store.get_curation())


@router.patch("/curation/featured-rules", response_model=FeaturedRules)
def patch_featured_rules(payload: FeaturedRulesUpdateRequest) -> FeaturedRules:
    try:
        updated = curation_store.update_featured_rules(
            min_rating=payload.min_rating,
            min_sold_count=payload.min_sold_count,
            overrides=payload.overrides,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return FeaturedRules(**updated)


@router.post("/curation/bundle-samples", response_model=BundleSample, status_code=status.HTTP_201_CREATED)
def create_bundle_sample(payload: BundleSampleCreateRequest) -> BundleSample:
    try:
        created = curation_store.add_bundle_sample(
            main_product_id=payload.main_product_id,
            companion_product_ids=payload.companion_product_ids,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return BundleSample(**created)


@router.put("/curation/bundle-samples/{sample_id}", response_model=BundleSample)
def update_bundle_sample(sample_id: str, payload: BundleSampleCreateRequest) -> BundleSample:
    try:
        updated = curation_store.add_bundle_sample(
            payload.main_product_id, payload.companion_product_ids, sample_id=sample_id
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail="Không tìm thấy mẫu mua kèm.") from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return BundleSample(**updated)


@router.delete("/curation/bundle-samples/{sample_id}", response_model=DeleteResponse)
def delete_bundle_sample(sample_id: str) -> DeleteResponse:
    if not curation_store.delete_bundle_sample(sample_id):
        raise HTTPException(status_code=404, detail="Không tìm thấy mẫu mua kèm.")
    return DeleteResponse(deleted=True, id=sample_id)
