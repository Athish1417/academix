"""Publisher CRUD routes (permission-gated)."""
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
from app.schemas.publisher import PublisherCreate, PublisherOut, PublisherUpdate
from app.services.publisher_service import PublisherService

router = APIRouter(prefix="/publishers", tags=["publishers"])


@router.get("", response_model=PaginatedResponse[PublisherOut])
async def list_publishers(
    params: PageParams = Depends(),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("publisher:read")),
) -> dict:
    publishers, total = await PublisherService(db).list_publishers(
        institution_id=current_user.institution_id,
        params=params,
        is_active=is_active,
    )
    return {
        "data": [PublisherOut.model_validate(p) for p in publishers],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[PublisherOut], status_code=status.HTTP_201_CREATED
)
async def create_publisher(
    payload: PublisherCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("publisher:create")),
) -> dict:
    publisher = await PublisherService(db).create_publisher(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": PublisherOut.model_validate(publisher)}


@router.get("/{publisher_id}", response_model=DataResponse[PublisherOut])
async def get_publisher(
    publisher_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("publisher:read")),
) -> dict:
    publisher = await PublisherService(db).get_publisher(
        publisher_id, institution_id=current_user.institution_id
    )
    return {"data": PublisherOut.model_validate(publisher)}


@router.patch("/{publisher_id}", response_model=DataResponse[PublisherOut])
async def update_publisher(
    publisher_id: uuid.UUID,
    payload: PublisherUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("publisher:update")),
) -> dict:
    publisher = await PublisherService(db).update_publisher(
        publisher_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": PublisherOut.model_validate(publisher)}


@router.delete("/{publisher_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_publisher(
    publisher_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("publisher:delete")),
) -> Response:
    await PublisherService(db).delete_publisher(
        publisher_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
