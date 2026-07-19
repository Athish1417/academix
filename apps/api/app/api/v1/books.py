"""Book CRUD routes (permission-gated)."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.book import BookCreate, BookOut, BookUpdate
from app.schemas.common import DataResponse, PaginatedResponse
from app.services.book_service import BookService

router = APIRouter(prefix="/books", tags=["books"])


@router.get("", response_model=PaginatedResponse[BookOut])
async def list_books(
    params: PageParams = Depends(),
    book_category_id: Optional[uuid.UUID] = Query(None),
    publisher_id: Optional[uuid.UUID] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("book:read")),
) -> dict:
    books, total = await BookService(db).list_books(
        institution_id=current_user.institution_id,
        params=params,
        book_category_id=book_category_id,
        publisher_id=publisher_id,
        is_active=is_active,
    )
    return {
        "data": [BookOut.model_validate(b) for b in books],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[BookOut], status_code=status.HTTP_201_CREATED
)
async def create_book(
    payload: BookCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("book:create")),
) -> dict:
    book = await BookService(db).create_book(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": BookOut.model_validate(book)}


@router.get("/{book_id}", response_model=DataResponse[BookOut])
async def get_book(
    book_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("book:read")),
) -> dict:
    book = await BookService(db).get_book(
        book_id, institution_id=current_user.institution_id
    )
    return {"data": BookOut.model_validate(book)}


@router.patch("/{book_id}", response_model=DataResponse[BookOut])
async def update_book(
    book_id: uuid.UUID,
    payload: BookUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("book:update")),
) -> dict:
    book = await BookService(db).update_book(
        book_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": BookOut.model_validate(book)}


@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_book(
    book_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("book:delete")),
) -> Response:
    await BookService(db).delete_book(
        book_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
