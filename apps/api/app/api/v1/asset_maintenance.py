"""Asset maintenance routes: CRUD + complete (permission-gated)."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.asset_maintenance import (
    AssetMaintenanceCreate,
    AssetMaintenanceOut,
    AssetMaintenanceUpdate,
)
from app.schemas.common import DataResponse, PaginatedResponse
from app.services.asset_maintenance_service import AssetMaintenanceService

router = APIRouter(prefix="/asset-maintenance", tags=["asset-maintenance"])


@router.get("", response_model=PaginatedResponse[AssetMaintenanceOut])
async def list_asset_maintenance(
    params: PageParams = Depends(),
    asset_id: Optional[uuid.UUID] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("assetmaintenance:read")),
) -> dict:
    records, total = await AssetMaintenanceService(db).list_maintenance(
        institution_id=current_user.institution_id,
        params=params,
        asset_id=asset_id,
        status=status_filter,
    )
    return {
        "data": [AssetMaintenanceOut.model_validate(r) for r in records],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "",
    response_model=DataResponse[AssetMaintenanceOut],
    status_code=status.HTTP_201_CREATED,
)
async def create_asset_maintenance(
    payload: AssetMaintenanceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("assetmaintenance:create")),
) -> dict:
    record = await AssetMaintenanceService(db).create(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": AssetMaintenanceOut.model_validate(record)}


@router.get("/{maintenance_id}", response_model=DataResponse[AssetMaintenanceOut])
async def get_asset_maintenance(
    maintenance_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("assetmaintenance:read")),
) -> dict:
    record = await AssetMaintenanceService(db).get_maintenance(
        maintenance_id, institution_id=current_user.institution_id
    )
    return {"data": AssetMaintenanceOut.model_validate(record)}


@router.patch("/{maintenance_id}", response_model=DataResponse[AssetMaintenanceOut])
async def update_asset_maintenance(
    maintenance_id: uuid.UUID,
    payload: AssetMaintenanceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("assetmaintenance:update")),
) -> dict:
    record = await AssetMaintenanceService(db).update(
        maintenance_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": AssetMaintenanceOut.model_validate(record)}


@router.post(
    "/{maintenance_id}/complete", response_model=DataResponse[AssetMaintenanceOut]
)
async def complete_asset_maintenance(
    maintenance_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("assetmaintenance:update")),
) -> dict:
    record = await AssetMaintenanceService(db).complete(
        maintenance_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": AssetMaintenanceOut.model_validate(record)}


@router.delete("/{maintenance_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_asset_maintenance(
    maintenance_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("assetmaintenance:delete")),
) -> Response:
    await AssetMaintenanceService(db).delete(
        maintenance_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
