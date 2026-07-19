"""Fee category CRUD routes (permission-gated)."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.common import DataResponse, PaginatedResponse
from app.schemas.fee_category import FeeCategoryCreate, FeeCategoryOut, FeeCategoryUpdate
from app.services.fee_category_service import FeeCategoryService

router = APIRouter(prefix="/fee-categories", tags=["fee-categories"])


@router.get("", response_model=PaginatedResponse[FeeCategoryOut])
async def list_fee_categories(
    params: PageParams = Depends(),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("feecategory:read")),
) -> dict:
    categories, total = await FeeCategoryService(db).list_fee_categories(
        institution_id=current_user.institution_id,
        params=params,
        is_active=is_active,
    )
    return {
        "data": [FeeCategoryOut.model_validate(c) for c in categories],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[FeeCategoryOut], status_code=status.HTTP_201_CREATED
)
async def create_fee_category(
    payload: FeeCategoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("feecategory:create")),
) -> dict:
    category = await FeeCategoryService(db).create_fee_category(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": FeeCategoryOut.model_validate(category)}


@router.get("/{category_id}", response_model=DataResponse[FeeCategoryOut])
async def get_fee_category(
    category_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("feecategory:read")),
) -> dict:
    category = await FeeCategoryService(db).get_fee_category(
        category_id, institution_id=current_user.institution_id
    )
    return {"data": FeeCategoryOut.model_validate(category)}


@router.patch("/{category_id}", response_model=DataResponse[FeeCategoryOut])
async def update_fee_category(
    category_id: uuid.UUID,
    payload: FeeCategoryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("feecategory:update")),
) -> dict:
    category = await FeeCategoryService(db).update_fee_category(
        category_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": FeeCategoryOut.model_validate(category)}


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_fee_category(
    category_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("feecategory:delete")),
) -> Response:
    await FeeCategoryService(db).delete_fee_category(
        category_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
