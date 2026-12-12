"""Health và readiness check cho ML service."""

from __future__ import annotations

from fastapi import APIRouter

from src.core.config import settings
from src.services.model_store import store
from src.schemas import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="ok", service=settings.app_name, version=settings.version)


@router.get("/ready")
def ready() -> dict:
    models = store.info()
    missing = [m["key"] for m in models if not m["exists"]]
    return {
        "status": "ready" if not missing else "degraded",
        "missing_models": missing,
    }
