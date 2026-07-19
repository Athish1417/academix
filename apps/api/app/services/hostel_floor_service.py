"""Hostel floor business logic: building FK rules."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.hostel_floor import HostelFloor
from app.repositories.hostel_building_repo import HostelBuildingRepository
from app.repositories.hostel_floor_repo import HostelFloorRepository
from app.schemas.hostel_floor import HostelFloorCreate, HostelFloorUpdate

_SEARCH_FIELDS = ("name",)


class HostelFloorService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.floors = HostelFloorRepository(db)
        self.buildings = HostelBuildingRepository(db)

    async def list_floors(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        hostel_building_id: Optional[uuid.UUID] = None,
    ) -> tuple[list[HostelFloor], int]:
        rows, total = await self.floors.list_and_count(
            institution_id=institution_id,
            filters={"hostel_building_id": hostel_building_id},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_floor(
        self, floor_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> HostelFloor:
        floor = await self.floors.get(floor_id, institution_id=institution_id)
        if floor is None:
            raise NotFoundException("Hostel floor not found")
        return floor

    async def _require_building(
        self, hostel_building_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        if await self.buildings.get(
            hostel_building_id, institution_id=institution_id
        ) is None:
            raise ValidationException(
                "Unknown hostel_building_id",
                details=[
                    {
                        "field": "hostel_building_id",
                        "message": "Unknown hostel building id",
                    }
                ],
            )

    async def create_floor(
        self,
        payload: HostelFloorCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> HostelFloor:
        await self._require_building(
            payload.hostel_building_id, institution_id=institution_id
        )
        floor = HostelFloor(
            hostel_building_id=payload.hostel_building_id,
            name=payload.name,
            floor_number=payload.floor_number,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.floors.add(floor)
        return await self.get_floor(floor.id, institution_id=institution_id)

    async def update_floor(
        self,
        floor_id: uuid.UUID,
        payload: HostelFloorUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> HostelFloor:
        floor = await self.get_floor(floor_id, institution_id=institution_id)

        if payload.hostel_building_id is not None:
            await self._require_building(
                payload.hostel_building_id, institution_id=institution_id
            )
            floor.hostel_building_id = payload.hostel_building_id
        if payload.name is not None:
            floor.name = payload.name
        if payload.floor_number is not None:
            floor.floor_number = payload.floor_number

        floor.updated_by = actor_id
        await self.db.flush()
        return await self.get_floor(floor.id, institution_id=institution_id)

    async def delete_floor(
        self,
        floor_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        floor = await self.get_floor(floor_id, institution_id=institution_id)
        await self.floors.soft_delete(floor, deleted_by=actor_id)
