"""Room CRUD routes (permission-gated)."""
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
from app.schemas.room import RoomCreate, RoomOut, RoomUpdate
from app.services.room_service import RoomService

router = APIRouter(prefix="/rooms", tags=["rooms"])


@router.get("", response_model=PaginatedResponse[RoomOut])
async def list_rooms(
    params: PageParams = Depends(),
    room_type: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("room:read")),
) -> dict:
    rooms, total = await RoomService(db).list_rooms(
        institution_id=current_user.institution_id,
        params=params,
        room_type=room_type,
        is_active=is_active,
    )
    return {
        "data": [RoomOut.model_validate(r) for r in rooms],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[RoomOut], status_code=status.HTTP_201_CREATED
)
async def create_room(
    payload: RoomCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("room:create")),
) -> dict:
    room = await RoomService(db).create_room(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": RoomOut.model_validate(room)}


@router.get("/{room_id}", response_model=DataResponse[RoomOut])
async def get_room(
    room_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("room:read")),
) -> dict:
    room = await RoomService(db).get_room(
        room_id, institution_id=current_user.institution_id
    )
    return {"data": RoomOut.model_validate(room)}


@router.patch("/{room_id}", response_model=DataResponse[RoomOut])
async def update_room(
    room_id: uuid.UUID,
    payload: RoomUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("room:update")),
) -> dict:
    room = await RoomService(db).update_room(
        room_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": RoomOut.model_validate(room)}


@router.delete("/{room_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_room(
    room_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("room:delete")),
) -> Response:
    await RoomService(db).delete_room(
        room_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
