"""Academic year business logic (one current year at a time)."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException
from app.core.pagination import PageParams
from app.models.academic_year import AcademicYear
from app.repositories.academic_year_repo import AcademicYearRepository
from app.schemas.academic_year import AcademicYearCreate, AcademicYearUpdate

_SEARCH_FIELDS = ("name",)


class AcademicYearService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.years = AcademicYearRepository(db)

    async def list_years(
        self, *, institution_id: uuid.UUID, params: PageParams,
        is_active: Optional[bool] = None,
        deleted_only: bool = False,
    ) -> tuple[list[AcademicYear], int]:
        rows, total = await self.years.list_and_count(
            institution_id=institution_id,
            filters={"is_active": is_active},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort or "-start_date",
            offset=params.offset,
            limit=params.limit,
            deleted_only=deleted_only,
        )
        return list(rows), total

    async def get_year(
        self, year_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> AcademicYear:
        year = await self.years.get(year_id, institution_id=institution_id)
        if year is None:
            raise NotFoundException("Academic year not found")
        return year

    async def create_year(
        self, payload: AcademicYearCreate, *, institution_id: uuid.UUID, actor_id: uuid.UUID
    ) -> AcademicYear:
        if await self.years.get_by_name(payload.name, institution_id=institution_id):
            raise ConflictException("An academic year with this name already exists")
        if payload.end_date < payload.start_date:
            raise ConflictException("end_date must be on or after start_date")
        if payload.is_current:
            await self.years.clear_current(institution_id=institution_id)
        year = AcademicYear(
            name=payload.name,
            code=payload.code,
            description=payload.description,
            start_date=payload.start_date,
            end_date=payload.end_date,
            is_current=payload.is_current,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.years.add(year)
        return await self.get_year(year.id, institution_id=institution_id)

    async def update_year(
        self, year_id: uuid.UUID, payload: AcademicYearUpdate, *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> AcademicYear:
        year = await self.get_year(year_id, institution_id=institution_id)
        if payload.name is not None and payload.name.lower() != year.name.lower():
            if await self.years.get_by_name(payload.name, institution_id=institution_id):
                raise ConflictException("An academic year with this name already exists")
            year.name = payload.name
        if payload.code is not None:
            year.code = payload.code
        if payload.description is not None:
            year.description = payload.description
        if payload.start_date is not None:
            year.start_date = payload.start_date
        if payload.end_date is not None:
            year.end_date = payload.end_date
        if year.end_date < year.start_date:
            raise ConflictException("end_date must be on or after start_date")
        if payload.is_current is not None:
            if payload.is_current:
                await self.years.clear_current(
                    institution_id=institution_id, except_id=year.id
                )
            year.is_current = payload.is_current
        if payload.is_active is not None:
            year.is_active = payload.is_active
        year.updated_by = actor_id
        await self.db.flush()
        return await self.get_year(year.id, institution_id=institution_id)

    async def delete_year(
        self, year_id: uuid.UUID, *, institution_id: uuid.UUID, actor_id: uuid.UUID
    ) -> None:
        year = await self.get_year(year_id, institution_id=institution_id)
        await self.years.soft_delete(year, deleted_by=actor_id)

    async def restore_year(
        self, year_id: uuid.UUID, *, institution_id: uuid.UUID, actor_id: uuid.UUID
    ) -> AcademicYear:
        year = await self.years.get(
            year_id, institution_id=institution_id, include_deleted=True
        )
        if year is None:
            raise NotFoundException("Academic year not found")
        if year.deleted_at is None:
            raise ConflictException("Academic year is not deleted")
        # A live year may have taken this name while it was deleted.
        clash = await self.years.get_by_name(year.name, institution_id=institution_id)
        if clash is not None and clash.id != year.id:
            raise ConflictException("An academic year with this name already exists")
        year.deleted_at = None
        year.deleted_by = None
        year.is_active = True
        year.updated_by = actor_id
        await self.db.flush()
        return await self.get_year(year.id, institution_id=institution_id)

    async def set_active(
        self, year_id: uuid.UUID, active: bool, *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> AcademicYear:
        year = await self.get_year(year_id, institution_id=institution_id)
        year.is_active = active
        # A deactivated year can no longer be the current one.
        if not active:
            year.is_current = False
        year.updated_by = actor_id
        await self.db.flush()
        return await self.get_year(year.id, institution_id=institution_id)

    async def set_current(
        self, year_id: uuid.UUID, *, institution_id: uuid.UUID, actor_id: uuid.UUID
    ) -> AcademicYear:
        year = await self.get_year(year_id, institution_id=institution_id)
        await self.years.clear_current(
            institution_id=institution_id, except_id=year.id
        )
        year.is_current = True
        year.is_active = True
        year.updated_by = actor_id
        await self.db.flush()
        return await self.get_year(year.id, institution_id=institution_id)
