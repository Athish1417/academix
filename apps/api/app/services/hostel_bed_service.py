"""Hostel bed business logic: room FK rules."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.hostel_bed import HostelBed
from app.repositories.hostel_bed_repo import HostelBedRepository
from app.repositories.hostel_room_repo import HostelRoomRepository
from app.schemas.hostel_bed import HostelBedCreate, HostelBedUpdate

_SEARCH_FIELDS = ("bed_number",)


class HostelBedService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.beds = HostelBedRepository(db)
        self.rooms = HostelRoomRepository(db)

    async def list_beds(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        hostel_room_id: Optional[uuid.UUID] = None,
        status: Optional[str] = None,
    ) -> tuple[list[HostelBed], int]:
        rows, total = await self.beds.list_and_count(
            institution_id=institution_id,
            filters={"hostel_room_id": hostel_room_id, "status": status},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_bed(
        self, bed_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> HostelBed:
        bed = await self.beds.get(bed_id, institution_id=institution_id)
        if bed is None:
            raise NotFoundException("Hostel bed not found")
        return bed

    async def _require_room(
        self, hostel_room_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        if await self.rooms.get(
            hostel_room_id, institution_id=institution_id
        ) is None:
            raise ValidationException(
                "Unknown hostel_room_id",
                details=[
                    {"field": "hostel_room_id", "message": "Unknown hostel room id"}
                ],
            )

    async def create_bed(
        self,
        payload: HostelBedCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> HostelBed:
        await self._require_room(
            payload.hostel_room_id, institution_id=institution_id
        )
        bed = HostelBed(
            hostel_room_id=payload.hostel_room_id,
            bed_number=payload.bed_number,
            status=payload.status.value,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.beds.add(bed)
        return await self.get_bed(bed.id, institution_id=institution_id)

    async def update_bed(
        self,
        bed_id: uuid.UUID,
        payload: HostelBedUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> HostelBed:
        bed = await self.get_bed(bed_id, institution_id=institution_id)

        if payload.hostel_room_id is not None:
            await self._require_room(
                payload.hostel_room_id, institution_id=institution_id
            )
            bed.hostel_room_id = payload.hostel_room_id
        if payload.bed_number is not None:
            bed.bed_number = payload.bed_number
        if payload.status is not None:
            bed.status = payload.status.value

        bed.updated_by = actor_id
        await self.db.flush()
        return await self.get_bed(bed.id, institution_id=institution_id)

    async def delete_bed(
        self,
        bed_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        bed = await self.get_bed(bed_id, institution_id=institution_id)
        await self.beds.soft_delete(bed, deleted_by=actor_id)
