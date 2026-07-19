"""Room business logic: unique code within a tenant."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException
from app.core.pagination import PageParams
from app.models.room import Room
from app.repositories.room_repo import RoomRepository
from app.schemas.room import RoomCreate, RoomUpdate

_SEARCH_FIELDS = ("name", "code")


class RoomService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.rooms = RoomRepository(db)

    async def list_rooms(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        room_type: Optional[str] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Room], int]:
        rows, total = await self.rooms.list_and_count(
            institution_id=institution_id,
            filters={"room_type": room_type, "is_active": is_active},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_room(
        self, room_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Room:
        room = await self.rooms.get(room_id, institution_id=institution_id)
        if room is None:
            raise NotFoundException("Room not found")
        return room

    async def create_room(
        self,
        payload: RoomCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Room:
        if await self.rooms.get_by_code(payload.code, institution_id=institution_id):
            raise ConflictException("A room with this code already exists")

        room = Room(
            name=payload.name,
            code=payload.code,
            building=payload.building,
            capacity=payload.capacity,
            room_type=payload.room_type.value,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.rooms.add(room)
        return await self.get_room(room.id, institution_id=institution_id)

    async def update_room(
        self,
        room_id: uuid.UUID,
        payload: RoomUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Room:
        room = await self.get_room(room_id, institution_id=institution_id)

        if payload.code is not None and payload.code.lower() != room.code.lower():
            if await self.rooms.get_by_code(payload.code, institution_id=institution_id):
                raise ConflictException("A room with this code already exists")
            room.code = payload.code
        if payload.name is not None:
            room.name = payload.name
        if payload.building is not None:
            room.building = payload.building
        if payload.capacity is not None:
            room.capacity = payload.capacity
        if payload.room_type is not None:
            room.room_type = payload.room_type.value
        if payload.is_active is not None:
            room.is_active = payload.is_active

        room.updated_by = actor_id
        await self.db.flush()
        return await self.get_room(room.id, institution_id=institution_id)

    async def delete_room(
        self,
        room_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        room = await self.get_room(room_id, institution_id=institution_id)
        await self.rooms.soft_delete(room, deleted_by=actor_id)
