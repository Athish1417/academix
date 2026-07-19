"""Section business logic: unique code + program/year/teacher/room FK rules."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.section import Section
from app.repositories.academic_year_repo import AcademicYearRepository
from app.repositories.program_repo import ProgramRepository
from app.repositories.room_repo import RoomRepository
from app.repositories.section_repo import SectionRepository
from app.repositories.teacher_repo import TeacherRepository
from app.schemas.section import SectionCreate, SectionUpdate

_SEARCH_FIELDS = ("name", "code")


class SectionService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.sections = SectionRepository(db)
        self.programs = ProgramRepository(db)
        self.years = AcademicYearRepository(db)
        self.teachers = TeacherRepository(db)
        self.rooms = RoomRepository(db)

    async def list_sections(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        program_id: Optional[uuid.UUID] = None,
        academic_year_id: Optional[uuid.UUID] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Section], int]:
        rows, total = await self.sections.list_and_count(
            institution_id=institution_id,
            filters={
                "program_id": program_id,
                "academic_year_id": academic_year_id,
                "is_active": is_active,
            },
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_section(
        self, section_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Section:
        section = await self.sections.get(section_id, institution_id=institution_id)
        if section is None:
            raise NotFoundException("Section not found")
        return section

    async def _require_program(
        self, program_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        if await self.programs.get(program_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown program_id",
                details=[{"field": "program_id", "message": "Unknown program id"}],
            )

    async def _validate_academic_year(
        self, academic_year_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if academic_year_id is None:
            return
        if await self.years.get(academic_year_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown academic_year_id",
                details=[
                    {"field": "academic_year_id", "message": "Unknown academic year id"}
                ],
            )

    async def _validate_class_teacher(
        self, class_teacher_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if class_teacher_id is None:
            return
        if await self.teachers.get(class_teacher_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown class_teacher_id",
                details=[
                    {"field": "class_teacher_id", "message": "Unknown teacher id"}
                ],
            )

    async def _validate_room(
        self, room_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if room_id is None:
            return
        if await self.rooms.get(room_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown room_id",
                details=[{"field": "room_id", "message": "Unknown room id"}],
            )

    async def create_section(
        self,
        payload: SectionCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Section:
        if await self.sections.get_by_code(payload.code, institution_id=institution_id):
            raise ConflictException("A section with this code already exists")
        await self._require_program(payload.program_id, institution_id=institution_id)
        await self._validate_academic_year(
            payload.academic_year_id, institution_id=institution_id
        )
        await self._validate_class_teacher(
            payload.class_teacher_id, institution_id=institution_id
        )
        await self._validate_room(payload.room_id, institution_id=institution_id)

        section = Section(
            name=payload.name,
            code=payload.code,
            capacity=payload.capacity,
            program_id=payload.program_id,
            academic_year_id=payload.academic_year_id,
            class_teacher_id=payload.class_teacher_id,
            room_id=payload.room_id,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.sections.add(section)
        return await self.get_section(section.id, institution_id=institution_id)

    async def update_section(
        self,
        section_id: uuid.UUID,
        payload: SectionUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Section:
        section = await self.get_section(section_id, institution_id=institution_id)

        if payload.code is not None and payload.code.lower() != section.code.lower():
            if await self.sections.get_by_code(
                payload.code, institution_id=institution_id
            ):
                raise ConflictException("A section with this code already exists")
            section.code = payload.code
        if payload.name is not None:
            section.name = payload.name
        if payload.capacity is not None:
            section.capacity = payload.capacity
        if payload.program_id is not None:
            await self._require_program(
                payload.program_id, institution_id=institution_id
            )
            section.program_id = payload.program_id
        if payload.academic_year_id is not None:
            await self._validate_academic_year(
                payload.academic_year_id, institution_id=institution_id
            )
            section.academic_year_id = payload.academic_year_id
        if payload.class_teacher_id is not None:
            await self._validate_class_teacher(
                payload.class_teacher_id, institution_id=institution_id
            )
            section.class_teacher_id = payload.class_teacher_id
        if payload.room_id is not None:
            await self._validate_room(payload.room_id, institution_id=institution_id)
            section.room_id = payload.room_id
        if payload.is_active is not None:
            section.is_active = payload.is_active

        section.updated_by = actor_id
        await self.db.flush()
        return await self.get_section(section.id, institution_id=institution_id)

    async def delete_section(
        self,
        section_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        section = await self.get_section(section_id, institution_id=institution_id)
        await self.sections.soft_delete(section, deleted_by=actor_id)
