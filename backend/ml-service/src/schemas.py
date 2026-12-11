"""Pydantic schema cho hợp đồng HTTP giữa backend và ML service.

ML chỉ trả về ``product_id`` + điểm số. Backend chịu trách nhiệm hydrate
giá/tồn kho/ảnh từ database để dữ liệu không bị cũ theo model.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class ScoredItem(BaseModel):
    product_id: str
    score: float = 0.0
    rank: int | None = None
    confidence: float | None = None
    lift: float | None = None
    support: float | None = None


class RecommendResponse(BaseModel):
    model: str
    version: str | None = None
    cold_start: bool = False
    items: list[ScoredItem] = Field(default_factory=list)


class SimilarRequest(BaseModel):
    product_id: str | int
    top_n: int = Field(default=8, ge=1, le=50)
    same_category_only: bool = False


class BundleRequest(BaseModel):
    product_ids: list[str | int] = Field(min_length=1, max_length=100)
    top_n: int = Field(default=6, ge=1, le=50)


class PersonalizedRequest(BaseModel):
    user_id: str | int
    top_n: int = Field(default=8, ge=1, le=50)
    category_slugs: list[str] = Field(default_factory=list, max_length=10)


class SearchParseRequest(BaseModel):
    query: str = Field(min_length=1, max_length=500)


class FeaturedItem(BaseModel):
    product_id: str
    rank: int
    score: float


class FeaturedResponse(BaseModel):
    model: str = "decision_tree"
    items: list[FeaturedItem] = Field(default_factory=list)


class TrainRequest(BaseModel):
    key: str | None = None


class TrainModelResult(BaseModel):
    status: Literal["pending", "running", "success", "error"]
    error: str | None = None
    finished_at: str | None = None


class TrainStatusResponse(BaseModel):
    running: bool
    current_key: str | None = None
    started_at: str | None = None
    finished_at: str | None = None
    results: dict[str, TrainModelResult] = Field(default_factory=dict)


class AutoLearnConfig(BaseModel):
    enabled: bool = True
    interval_hours: int = Field(default=12, ge=1, le=168)
    last_checked_at: str | None = None
    last_auto_trained_at: str | None = None


class AutoLearnUpdateRequest(BaseModel):
    enabled: bool | None = None
    interval_hours: int | None = Field(default=None, ge=1, le=168)


class FeaturedRules(BaseModel):
    min_rating: float = Field(default=4.2, ge=0.0, le=5.0)
    min_sold_count: int = Field(default=3, ge=0)
    overrides: dict[str, bool] = Field(default_factory=dict)


class FeaturedRulesUpdateRequest(BaseModel):
    min_rating: float | None = Field(default=None, ge=0.0, le=5.0)
    min_sold_count: int | None = Field(default=None, ge=0)
    overrides: dict[str, bool | None] | None = None


class BundleSample(BaseModel):
    id: str
    main_product_id: str
    companion_product_ids: list[str]
    created_at: str


class BundleSampleCreateRequest(BaseModel):
    main_product_id: str | int
    companion_product_ids: list[str | int] = Field(min_length=1, max_length=20)


class CurationResponse(BaseModel):
    featured_rules: FeaturedRules
    bundle_samples: list[BundleSample] = Field(default_factory=list)


class CurationUpdateRequest(BaseModel):
    featured_rules: FeaturedRulesUpdateRequest | None = None


class AdminStatusResponse(BaseModel):
    online: bool = True
    last_trained_at: str | None = None
    auto_learn: AutoLearnConfig
    training: TrainStatusResponse


class DeleteResponse(BaseModel):
    deleted: bool = True
    id: str


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
