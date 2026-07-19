"""Hostel building business logic: unique code + warden FK rules."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.hostel_building import HostelBuilding
from app.repositories.hostel_building_repo import HostelBuildingRepository
from app.repositories.teacher_repo import TeacherRepository
from app.schemas.hostel_building import HostelBuildingCreate, HostelBuildingUpdate

_SEARCH_FIELDS = ("name", "code")


class HostelBuildingService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.buildings = HostelBuildingRepository(db)
        self.teachers = TeacherRepository(db)

    async def list_buildings(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        gender: Optional[str] = None,
    ) -> tuple[list[HostelBuilding], int]:
        rows, total = await self.buildings.list_and_count(
            institution_id=institution_id,
            filters={"gender": gender},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_building(
        self, building_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> HostelBuilding:
        building = await self.buildings.get(building_id, institution_id=institution_id)
        if building is None:
            raise NotFoundException("Hostel building not found")
        return building

    async def _validate_warden(
        self, warden_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if warden_id is None:
            return
        if await self.teachers.get(warden_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown warden_id",
                details=[{"field": "warden_id", "message": "Unknown teacher id"}],
            )

    async def create_building(
        self,
        payload: HostelBuildingCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> HostelBuilding:
        if await self.buildings.get_by_code(payload.code, institution_id=institution_id):
            raise ConflictException("A hostel building with this code already exists")
        await self._validate_warden(payload.warden_id, institution_id=institution_id)

        building = HostelBuilding(
            name=payload.name,
            code=payload.code,
            gender=payload.gender.value,
            warden_id=payload.warden_id,
            monthly_fee=payload.monthly_fee,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.buildings.add(building)
        return await self.get_building(building.id, institution_id=institution_id)

    async def update_building(
        self,
        building_id: uuid.UUID,
        payload: HostelBuildingUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> HostelBuilding:
        building = await self.get_building(building_id, institution_id=institution_id)

        if payload.code is not None and payload.code.lower() != building.code.lower():
            if await self.buildings.get_by_code(
                payload.code, institution_id=institution_id
            ):
                raise ConflictException(
                    "A hostel building with this code already exists"
                )
            building.code = payload.code
        if payload.name is not None:
            building.name = payload.name
        if payload.gender is not None:
            building.gender = payload.gender.value
        if payload.warden_id is not None:
            await self._validate_warden(payload.warden_id, institution_id=institution_id)
            building.warden_id = payload.warden_id
        if payload.monthly_fee is not None:
            building.monthly_fee = payload.monthly_fee

        building.updated_by = actor_id
        await self.db.flush()
        return await self.get_building(building.id, institution_id=institution_id)

    async def delete_building(
        self,
        building_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        building = await self.get_building(building_id, institution_id=institution_id)
        await self.buildings.soft_delete(building, deleted_by=actor_id)
