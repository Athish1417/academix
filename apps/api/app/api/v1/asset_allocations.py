"""Asset allocation routes: allocate + return + list/get (permission-gated)."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.asset_allocation import (
    AssetAllocationCreate,
    AssetAllocationOut,
    AssetReturnIn,
)
from app.schemas.common import DataResponse, PaginatedResponse
from app.services.asset_allocation_service import AssetAllocationService

router = APIRouter(prefix="/asset-allocations", tags=["asset-allocations"])


@router.get("", response_model=PaginatedResponse[AssetAllocationOut])
async def list_asset_allocations(
    params: PageParams = Depends(),
    asset_id: Optional[uuid.UUID] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("assetallocation:read")),
) -> dict:
    allocations, total = await AssetAllocationService(db).list_allocations(
        institution_id=current_user.institution_id,
        params=params,
        asset_id=asset_id,
        status=status_filter,
    )
    return {
        "data": [AssetAllocationOut.model_validate(a) for a in allocations],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "",
    response_model=DataResponse[AssetAllocationOut],
    status_code=status.HTTP_201_CREATED,
)
async def allocate_asset(
    payload: AssetAllocationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("assetallocation:create")),
) -> dict:
    allocation = await AssetAllocationService(db).allocate(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": AssetAllocationOut.model_validate(allocation)}


@router.get("/{allocation_id}", response_model=DataResponse[AssetAllocationOut])
async def get_asset_allocation(
    allocation_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("assetallocation:read")),
) -> dict:
    allocation = await AssetAllocationService(db).get_allocation(
        allocation_id, institution_id=current_user.institution_id
    )
    return {"data": AssetAllocationOut.model_validate(allocation)}


@router.post(
    "/{allocation_id}/return", response_model=DataResponse[AssetAllocationOut]
)
async def return_asset(
    allocation_id: uuid.UUID,
    payload: AssetReturnIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("assetallocation:update")),
) -> dict:
    allocation = await AssetAllocationService(db).return_asset(
        allocation_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": AssetAllocationOut.model_validate(allocation)}
