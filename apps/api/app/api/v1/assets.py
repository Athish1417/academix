"""Asset CRUD routes (permission-gated)."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.asset import AssetCreate, AssetOut, AssetUpdate
from app.schemas.common import DataResponse, PaginatedResponse
from app.services.asset_service import AssetService

router = APIRouter(prefix="/assets", tags=["assets"])


@router.get("", response_model=PaginatedResponse[AssetOut])
async def list_assets(
    params: PageParams = Depends(),
    asset_category_id: Optional[uuid.UUID] = Query(None),
    vendor_id: Optional[uuid.UUID] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("asset:read")),
) -> dict:
    assets, total = await AssetService(db).list_assets(
        institution_id=current_user.institution_id,
        params=params,
        asset_category_id=asset_category_id,
        vendor_id=vendor_id,
        status=status_filter,
        is_active=is_active,
    )
    return {
        "data": [AssetOut.model_validate(a) for a in assets],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[AssetOut], status_code=status.HTTP_201_CREATED
)
async def create_asset(
    payload: AssetCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("asset:create")),
) -> dict:
    asset = await AssetService(db).create_asset(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": AssetOut.model_validate(asset)}


@router.get("/{asset_id}", response_model=DataResponse[AssetOut])
async def get_asset(
    asset_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("asset:read")),
) -> dict:
    asset = await AssetService(db).get_asset(
        asset_id, institution_id=current_user.institution_id
    )
    return {"data": AssetOut.model_validate(asset)}


@router.patch("/{asset_id}", response_model=DataResponse[AssetOut])
async def update_asset(
    asset_id: uuid.UUID,
    payload: AssetUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("asset:update")),
) -> dict:
    asset = await AssetService(db).update_asset(
        asset_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": AssetOut.model_validate(asset)}


@router.delete("/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_asset(
    asset_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("asset:delete")),
) -> Response:
    await AssetService(db).delete_asset(
        asset_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
