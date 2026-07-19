"""Inventory dashboard route (permission-gated)."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.database.session import get_db
from app.models.user import User
from app.schemas.asset import InventoryDashboard
from app.schemas.common import DataResponse
from app.services.asset_service import AssetService

router = APIRouter(tags=["inventory"])


@router.get("/inventory/dashboard", response_model=DataResponse[InventoryDashboard])
async def inventory_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("asset:read")),
) -> dict:
    dashboard = await AssetService(db).dashboard(
        institution_id=current_user.institution_id
    )
    return {"data": dashboard}
