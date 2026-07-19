"""Author CRUD routes (permission-gated)."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.author import AuthorCreate, AuthorOut, AuthorUpdate
from app.schemas.common import DataResponse, PaginatedResponse
from app.services.author_service import AuthorService

router = APIRouter(prefix="/authors", tags=["authors"])


@router.get("", response_model=PaginatedResponse[AuthorOut])
async def list_authors(
    params: PageParams = Depends(),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("author:read")),
) -> dict:
    authors, total = await AuthorService(db).list_authors(
        institution_id=current_user.institution_id,
        params=params,
        is_active=is_active,
    )
    return {
        "data": [AuthorOut.model_validate(a) for a in authors],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[AuthorOut], status_code=status.HTTP_201_CREATED
)
async def create_author(
    payload: AuthorCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("author:create")),
) -> dict:
    author = await AuthorService(db).create_author(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": AuthorOut.model_validate(author)}


@router.get("/{author_id}", response_model=DataResponse[AuthorOut])
async def get_author(
    author_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("author:read")),
) -> dict:
    author = await AuthorService(db).get_author(
        author_id, institution_id=current_user.institution_id
    )
    return {"data": AuthorOut.model_validate(author)}


@router.patch("/{author_id}", response_model=DataResponse[AuthorOut])
async def update_author(
    author_id: uuid.UUID,
    payload: AuthorUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("author:update")),
) -> dict:
    author = await AuthorService(db).update_author(
        author_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": AuthorOut.model_validate(author)}


@router.delete("/{author_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_author(
    author_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("author:delete")),
) -> Response:
    await AuthorService(db).delete_author(
        author_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
