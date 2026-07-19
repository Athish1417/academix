"""Hostel room CRUD routes (permission-gated)."""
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
from app.schemas.hostel_room import HostelRoomCreate, HostelRoomOut, HostelRoomUpdate
from app.services.hostel_room_service import HostelRoomService

router = APIRouter(prefix="/hostel-rooms", tags=["hostel-rooms"])


@router.get("", response_model=PaginatedResponse[HostelRoomOut])
async def list_hostel_rooms(
    params: PageParams = Depends(),
    hostel_floor_id: Optional[uuid.UUID] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelroom:read")),
) -> dict:
    service = HostelRoomService(db)
    rooms, total = await service.list_rooms(
        institution_id=current_user.institution_id,
        params=params,
        hostel_floor_id=hostel_floor_id,
        status=status_filter,
    )
    return {
        "data": [
            await service.serialize(r, institution_id=current_user.institution_id)
            for r in rooms
        ],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "",
    response_model=DataResponse[HostelRoomOut],
    status_code=status.HTTP_201_CREATED,
)
async def create_hostel_room(
    payload: HostelRoomCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelroom:create")),
) -> dict:
    service = HostelRoomService(db)
    room = await service.create_room(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {
        "data": await service.serialize(
            room, institution_id=current_user.institution_id
        )
    }


@router.get("/{room_id}", response_model=DataResponse[HostelRoomOut])
async def get_hostel_room(
    room_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelroom:read")),
) -> dict:
    service = HostelRoomService(db)
    room = await service.get_room(
        room_id, institution_id=current_user.institution_id
    )
    return {
        "data": await service.serialize(
            room, institution_id=current_user.institution_id
        )
    }


@router.patch("/{room_id}", response_model=DataResponse[HostelRoomOut])
async def update_hostel_room(
    room_id: uuid.UUID,
    payload: HostelRoomUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelroom:update")),
) -> dict:
    service = HostelRoomService(db)
    room = await service.update_room(
        room_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {
        "data": await service.serialize(
            room, institution_id=current_user.institution_id
        )
    }


@router.delete("/{room_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_hostel_room(
    room_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelroom:delete")),
) -> Response:
    await HostelRoomService(db).delete_room(
        room_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
