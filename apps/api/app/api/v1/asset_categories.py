"""Asset category CRUD routes (permission-gated)."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.asset_category import (
    AssetCategoryCreate,
    AssetCategoryOut,
    AssetCategoryUpdate,
)
from app.schemas.common import DataResponse, PaginatedResponse
from app.services.asset_category_service import AssetCategoryService

router = APIRouter(prefix="/asset-categories", tags=["asset-categories"])


@router.get("", response_model=PaginatedResponse[AssetCategoryOut])
async def list_asset_categories(
    params: PageParams = Depends(),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("assetcategory:read")),
) -> dict:
    categories, total = await AssetCategoryService(db).list_categories(
        institution_id=current_user.institution_id,
        params=params,
        is_active=is_active,
    )
    return {
        "data": [AssetCategoryOut.model_validate(c) for c in categories],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[AssetCategoryOut], status_code=status.HTTP_201_CREATED
)
async def create_asset_category(
    payload: AssetCategoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("assetcategory:create")),
) -> dict:
    category = await AssetCategoryService(db).create_category(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": AssetCategoryOut.model_validate(category)}


@router.get("/{category_id}", response_model=DataResponse[AssetCategoryOut])
async def get_asset_category(
    category_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("assetcategory:read")),
) -> dict:
    category = await AssetCategoryService(db).get_category(
        category_id, institution_id=current_user.institution_id
    )
    return {"data": AssetCategoryOut.model_validate(category)}


@router.patch("/{category_id}", response_model=DataResponse[AssetCategoryOut])
async def update_asset_category(
    category_id: uuid.UUID,
    payload: AssetCategoryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("assetcategory:update")),
) -> dict:
    category = await AssetCategoryService(db).update_category(
        category_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": AssetCategoryOut.model_validate(category)}


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_asset_category(
    category_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("assetcategory:delete")),
) -> Response:
    await AssetCategoryService(db).delete_category(
        category_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
