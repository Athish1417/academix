"""BookCategory CRUD routes (permission-gated)."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.book_category import (
    BookCategoryCreate,
    BookCategoryOut,
    BookCategoryUpdate,
)
from app.schemas.common import DataResponse, PaginatedResponse
from app.services.book_category_service import BookCategoryService

router = APIRouter(prefix="/book-categories", tags=["book-categories"])


@router.get("", response_model=PaginatedResponse[BookCategoryOut])
async def list_book_categories(
    params: PageParams = Depends(),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("bookcategory:read")),
) -> dict:
    categories, total = await BookCategoryService(db).list_categories(
        institution_id=current_user.institution_id,
        params=params,
        is_active=is_active,
    )
    return {
        "data": [BookCategoryOut.model_validate(c) for c in categories],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[BookCategoryOut], status_code=status.HTTP_201_CREATED
)
async def create_book_category(
    payload: BookCategoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("bookcategory:create")),
) -> dict:
    category = await BookCategoryService(db).create_category(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": BookCategoryOut.model_validate(category)}


@router.get("/{category_id}", response_model=DataResponse[BookCategoryOut])
async def get_book_category(
    category_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("bookcategory:read")),
) -> dict:
    category = await BookCategoryService(db).get_category(
        category_id, institution_id=current_user.institution_id
    )
    return {"data": BookCategoryOut.model_validate(category)}


@router.patch("/{category_id}", response_model=DataResponse[BookCategoryOut])
async def update_book_category(
    category_id: uuid.UUID,
    payload: BookCategoryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("bookcategory:update")),
) -> dict:
    category = await BookCategoryService(db).update_category(
        category_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": BookCategoryOut.model_validate(category)}


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_book_category(
    category_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("bookcategory:delete")),
) -> Response:
    await BookCategoryService(db).delete_category(
        category_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
