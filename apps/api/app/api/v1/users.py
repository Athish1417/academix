"""User CRUD routes (permission-gated)."""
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
from app.schemas.user import ResetPasswordIn, UserCreate, UserOut, UserUpdate
from app.services.user_service import UserService
from app.utils.serializers import serialize_user

router = APIRouter(prefix="/users", tags=["users"])


@router.get("", response_model=PaginatedResponse[UserOut])
async def list_users(
    params: PageParams = Depends(),
    role: Optional[str] = Query(None, description="Filter by role name"),
    is_active: Optional[bool] = Query(None),
    department_id: Optional[uuid.UUID] = Query(None, description="Filter by department"),
    deleted: bool = Query(False, description="List soft-deleted users only"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("user:read")),
) -> dict:
    users, total = await UserService(db).list_users(
        institution_id=current_user.institution_id,
        params=params,
        role=role,
        is_active=is_active,
        department_id=department_id,
        deleted_only=deleted,
    )
    return {
        "data": [serialize_user(u) for u in users],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post("", response_model=DataResponse[UserOut], status_code=status.HTTP_201_CREATED)
async def create_user(
    payload: UserCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("user:create")),
) -> dict:
    user = await UserService(db).create_user(
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_user(user)}


@router.get("/{user_id}", response_model=DataResponse[UserOut])
async def get_user(
    user_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("user:read")),
) -> dict:
    user = await UserService(db).get_user(
        user_id, institution_id=current_user.institution_id
    )
    return {"data": serialize_user(user)}


@router.patch("/{user_id}", response_model=DataResponse[UserOut])
async def update_user(
    user_id: uuid.UUID,
    payload: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("user:update")),
) -> dict:
    user = await UserService(db).update_user(
        user_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_user(user)}


@router.post("/{user_id}/reset-password", status_code=status.HTTP_204_NO_CONTENT)
async def reset_password(
    user_id: uuid.UUID,
    payload: ResetPasswordIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("user:update")),
) -> Response:
    await UserService(db).reset_password(
        user_id,
        payload.new_password,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("user:delete")),
) -> Response:
    await UserService(db).delete_user(
        user_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{user_id}/restore", response_model=DataResponse[UserOut])
async def restore_user(
    user_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("user:delete")),
) -> dict:
    user = await UserService(db).restore_user(
        user_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_user(user)}


@router.post("/{user_id}/activate", response_model=DataResponse[UserOut])
async def activate_user(
    user_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("user:update")),
) -> dict:
    user = await UserService(db).set_active(
        user_id,
        True,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_user(user)}


@router.post("/{user_id}/deactivate", response_model=DataResponse[UserOut])
async def deactivate_user(
    user_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("user:update")),
) -> dict:
    user = await UserService(db).set_active(
        user_id,
        False,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_user(user)}
