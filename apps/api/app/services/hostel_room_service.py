"""Hostel room business logic: floor FK rules + available-bed serialization."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.hostel_room import HostelRoom
from app.repositories.hostel_bed_repo import HostelBedRepository
from app.repositories.hostel_floor_repo import HostelFloorRepository
from app.repositories.hostel_room_repo import HostelRoomRepository
from app.schemas.hostel_room import HostelRoomCreate, HostelRoomOut, HostelRoomUpdate

_SEARCH_FIELDS = ("room_number", "room_type")


class HostelRoomService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.rooms = HostelRoomRepository(db)
        self.floors = HostelFloorRepository(db)
        self.beds = HostelBedRepository(db)

    async def list_rooms(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        hostel_floor_id: Optional[uuid.UUID] = None,
        status: Optional[str] = None,
    ) -> tuple[list[HostelRoom], int]:
        rows, total = await self.rooms.list_and_count(
            institution_id=institution_id,
            filters={"hostel_floor_id": hostel_floor_id, "status": status},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_room(
        self, room_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> HostelRoom:
        room = await self.rooms.get(room_id, institution_id=institution_id)
        if room is None:
            raise NotFoundException("Hostel room not found")
        return room

    async def serialize(
        self, room: HostelRoom, *, institution_id: uuid.UUID
    ) -> HostelRoomOut:
        """Build a HostelRoomOut with available_beds populated from the bed repo."""
        out = HostelRoomOut.model_validate(room)
        out.available_beds = await self.beds.count_available(
            room.id, institution_id=institution_id
        )
        return out

    async def _require_floor(
        self, hostel_floor_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        if await self.floors.get(
            hostel_floor_id, institution_id=institution_id
        ) is None:
            raise ValidationException(
                "Unknown hostel_floor_id",
                details=[
                    {"field": "hostel_floor_id", "message": "Unknown hostel floor id"}
                ],
            )

    async def create_room(
        self,
        payload: HostelRoomCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> HostelRoom:
        await self._require_floor(
            payload.hostel_floor_id, institution_id=institution_id
        )
        room = HostelRoom(
            hostel_floor_id=payload.hostel_floor_id,
            room_number=payload.room_number,
            capacity=payload.capacity,
            room_type=payload.room_type,
            status=payload.status,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.rooms.add(room)
        return await self.get_room(room.id, institution_id=institution_id)

    async def update_room(
        self,
        room_id: uuid.UUID,
        payload: HostelRoomUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> HostelRoom:
        room = await self.get_room(room_id, institution_id=institution_id)

        if payload.hostel_floor_id is not None:
            await self._require_floor(
                payload.hostel_floor_id, institution_id=institution_id
            )
            room.hostel_floor_id = payload.hostel_floor_id
        if payload.room_number is not None:
            room.room_number = payload.room_number
        if payload.capacity is not None:
            room.capacity = payload.capacity
        if payload.room_type is not None:
            room.room_type = payload.room_type
        if payload.status is not None:
            room.status = payload.status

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
