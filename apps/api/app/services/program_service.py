"""Program business logic + tenant/FK rules."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.program import Program
from app.repositories.course_repo import CourseRepository
from app.repositories.department_repo import DepartmentRepository
from app.repositories.program_repo import ProgramRepository
from app.schemas.program import ProgramCreate, ProgramUpdate

_SEARCH_FIELDS = ("name", "code")


class ProgramService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.programs = ProgramRepository(db)
        self.departments = DepartmentRepository(db)
        self.courses = CourseRepository(db)

    async def list_programs(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        level: Optional[str] = None,
        department_id: Optional[uuid.UUID] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Program], int]:
        rows, total = await self.programs.list_and_count(
            institution_id=institution_id,
            filters={
                "level": level,
                "department_id": department_id,
                "is_active": is_active,
            },
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_program(
        self, program_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Program:
        program = await self.programs.get(program_id, institution_id=institution_id)
        if program is None:
            raise NotFoundException("Program not found")
        return program

    async def _validate_department(
        self, department_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if department_id is None:
            return
        dept = await self.departments.get(department_id, institution_id=institution_id)
        if dept is None:
            raise ValidationException(
                "Unknown department_id",
                details=[{"field": "department_id", "message": "Unknown department id"}],
            )

    async def create_program(
        self,
        payload: ProgramCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Program:
        if await self.programs.get_by_code(payload.code, institution_id=institution_id):
            raise ConflictException("A program with this code already exists")
        await self._validate_department(
            payload.department_id, institution_id=institution_id
        )

        program = Program(
            name=payload.name,
            code=payload.code,
            description=payload.description,
            level=payload.level.value,
            duration_years=payload.duration_years,
            department_id=payload.department_id,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.programs.add(program)
        return await self.get_program(program.id, institution_id=institution_id)

    async def update_program(
        self,
        program_id: uuid.UUID,
        payload: ProgramUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Program:
        program = await self.get_program(program_id, institution_id=institution_id)

        if payload.code is not None and payload.code.lower() != program.code.lower():
            if await self.programs.get_by_code(
                payload.code, institution_id=institution_id
            ):
                raise ConflictException("A program with this code already exists")
            program.code = payload.code
        if payload.name is not None:
            program.name = payload.name
        if payload.description is not None:
            program.description = payload.description
        if payload.level is not None:
            program.level = payload.level.value
        if payload.duration_years is not None:
            program.duration_years = payload.duration_years
        if payload.department_id is not None:
            await self._validate_department(
                payload.department_id, institution_id=institution_id
            )
            program.department_id = payload.department_id
        if payload.is_active is not None:
            program.is_active = payload.is_active

        program.updated_by = actor_id
        await self.db.flush()
        return await self.get_program(program.id, institution_id=institution_id)

    async def delete_program(
        self,
        program_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        program = await self.get_program(program_id, institution_id=institution_id)
        course_count = await self.courses.count(
            institution_id=institution_id, filters={"program_id": program_id}
        )
        if course_count > 0:
            raise ConflictException("Cannot delete a program that still has courses")
        await self.programs.soft_delete(program, deleted_by=actor_id)
