"""Health / readiness endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.database.session import get_db

router = APIRouter(tags=["health"])


async def _check_db(db: AsyncSession) -> str:
    try:
        await db.execute(text("SELECT 1"))
        return "ok"
    except Exception:
        return "error"


@router.get("/health", summary="Service health check")
async def health(db: AsyncSession = Depends(get_db)) -> dict:
    return {
        "status": "ok",
        "version": settings.VERSION,
        "db": await _check_db(db),
    }
