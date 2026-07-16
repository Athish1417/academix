"""Parent/Guardian CRUD routes (permission-gated)."""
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
from app.schemas.parent import ParentCreate, ParentOut, ParentUpdate
from app.services.parent_service import ParentService
from app.utils.serializers import serialize_parent

router = APIRouter(prefix="/parents", tags=["parents"])


@router.get("", response_model=PaginatedResponse[ParentOut])
async def list_parents(
    params: PageParams = Depends(),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("parent:read")),
) -> dict:
    parents, total = await ParentService(db).list_parents(
        institution_id=current_user.institution_id, params=params, is_active=is_active
    )
    return {
        "data": [serialize_parent(p) for p in parents],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[ParentOut], status_code=status.HTTP_201_CREATED
)
async def create_parent(
    payload: ParentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("parent:create")),
) -> dict:
    parent = await ParentService(db).create_parent(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": serialize_parent(parent)}


@router.get("/{parent_id}", response_model=DataResponse[ParentOut])
async def get_parent(
    parent_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("parent:read")),
) -> dict:
    parent = await ParentService(db).get_parent(
        parent_id, institution_id=current_user.institution_id
    )
    return {"data": serialize_parent(parent)}


@router.patch("/{parent_id}", response_model=DataResponse[ParentOut])
async def update_parent(
    parent_id: uuid.UUID,
    payload: ParentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("parent:update")),
) -> dict:
    parent = await ParentService(db).update_parent(
        parent_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_parent(parent)}


@router.delete("/{parent_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_parent(
    parent_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("parent:delete")),
) -> Response:
    await ParentService(db).delete_parent(
        parent_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
