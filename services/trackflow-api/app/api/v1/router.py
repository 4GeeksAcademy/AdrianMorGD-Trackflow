"""Versioned public API router."""

from fastapi import APIRouter

from app.api.v1.incidents import router as incident_router
from app.api.v1.suppliers import router as supplier_router
from app.api.v1.users import router as user_router

router = APIRouter(prefix="/api/v1")
router.include_router(supplier_router)
router.include_router(user_router)
router.include_router(incident_router)