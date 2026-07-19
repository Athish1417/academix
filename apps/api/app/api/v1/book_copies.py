"""BookCopy CRUD routes (gated by the `book` resource)."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.book_copy import BookCopyCreate, BookCopyOut, BookCopyUpdate
from app.schemas.common import DataResponse, PaginatedResponse
from app.services.book_copy_service import BookCopyService

router = APIRouter(prefix="/book-copies", tags=["book-copies"])


@router.get("", response_model=PaginatedResponse[BookCopyOut])
async def list_book_copies(
    params: PageParams = Depends(),
    book_id: Optional[uuid.UUID] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("book:read")),
) -> dict:
    copies, total = await BookCopyService(db).list_copies(
        institution_id=current_user.institution_id,
        params=params,
        book_id=book_id,
        status=status_filter,
        is_active=is_active,
    )
    return {
        "data": [BookCopyOut.model_validate(c) for c in copies],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[BookCopyOut], status_code=status.HTTP_201_CREATED
)
async def create_book_copy(
    payload: BookCopyCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("book:create")),
) -> dict:
    copy = await BookCopyService(db).create_copy(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": BookCopyOut.model_validate(copy)}


@router.get("/{copy_id}", response_model=DataResponse[BookCopyOut])
async def get_book_copy(
    copy_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("book:read")),
) -> dict:
    copy = await BookCopyService(db).get_copy(
        copy_id, institution_id=current_user.institution_id
    )
    return {"data": BookCopyOut.model_validate(copy)}


@router.patch("/{copy_id}", response_model=DataResponse[BookCopyOut])
async def update_book_copy(
    copy_id: uuid.UUID,
    payload: BookCopyUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("book:update")),
) -> dict:
    copy = await BookCopyService(db).update_copy(
        copy_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": BookCopyOut.model_validate(copy)}


@router.delete("/{copy_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_book_copy(
    copy_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("book:delete")),
) -> Response:
    await BookCopyService(db).delete_copy(
        copy_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
