"""Department business logic + tenant/dependency rules."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.department import Department
from app.models.teacher import Teacher
from app.repositories.department_repo import DepartmentRepository
from app.repositories.program_repo import ProgramRepository
from app.repositories.subject_repo import SubjectRepository
from app.repositories.teacher_repo import TeacherRepository
from app.schemas.department import DepartmentCreate, DepartmentUpdate

_SEARCH_FIELDS = ("name", "code")


class DepartmentService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.departments = DepartmentRepository(db)
        self.teachers = TeacherRepository(db)
        self.subjects = SubjectRepository(db)
        self.programs = ProgramRepository(db)

    async def list_departments(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Department], int]:
        rows, total = await self.departments.list_and_count(
            institution_id=institution_id,
            filters={"is_active": is_active},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_department(
        self, department_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Department:
        department = await self.departments.get(
            department_id, institution_id=institution_id
        )
        if department is None:
            raise NotFoundException("Department not found")
        return department

    async def resolve_head_teachers(
        self, departments: list[Department], *, institution_id: uuid.UUID
    ) -> dict[uuid.UUID, Teacher]:
        head_ids = [d.head_teacher_id for d in departments if d.head_teacher_id]
        if not head_ids:
            return {}
        teachers = await self.teachers.get_many(head_ids, institution_id=institution_id)
        return {t.id: t for t in teachers}

    async def _validate_head_teacher(
        self, head_teacher_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if head_teacher_id is None:
            return
        teacher = await self.teachers.get(head_teacher_id, institution_id=institution_id)
        if teacher is None:
            raise ValidationException(
                "Unknown head_teacher_id",
                details=[{"field": "head_teacher_id", "message": "Unknown teacher id"}],
            )

    async def create_department(
        self,
        payload: DepartmentCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Department:
        existing = await self.departments.get_by_code(
            payload.code, institution_id=institution_id
        )
        if existing is not None:
            raise ConflictException("A department with this code already exists")
        await self._validate_head_teacher(
            payload.head_teacher_id, institution_id=institution_id
        )

        department = Department(
            name=payload.name,
            code=payload.code,
            description=payload.description,
            head_teacher_id=payload.head_teacher_id,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.departments.add(department)
        return await self.get_department(department.id, institution_id=institution_id)

    async def update_department(
        self,
        department_id: uuid.UUID,
        payload: DepartmentUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Department:
        department = await self.get_department(
            department_id, institution_id=institution_id
        )

        if payload.code is not None and payload.code.lower() != department.code.lower():
            clash = await self.departments.get_by_code(
                payload.code, institution_id=institution_id
            )
            if clash is not None:
                raise ConflictException("A department with this code already exists")
            department.code = payload.code
        if payload.name is not None:
            department.name = payload.name
        if payload.description is not None:
            department.description = payload.description
        if payload.head_teacher_id is not None:
            await self._validate_head_teacher(
                payload.head_teacher_id, institution_id=institution_id
            )
            department.head_teacher_id = payload.head_teacher_id
        if payload.is_active is not None:
            department.is_active = payload.is_active

        department.updated_by = actor_id
        await self.db.flush()
        return await self.get_department(department.id, institution_id=institution_id)

    async def delete_department(
        self,
        department_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        department = await self.get_department(
            department_id, institution_id=institution_id
        )
        for repo, label in (
            (self.subjects, "subjects"),
            (self.programs, "programs"),
            (self.teachers, "teachers"),
        ):
            count = await repo.count(
                institution_id=institution_id,
                filters={"department_id": department_id},
            )
            if count > 0:
                raise ConflictException(
                    f"Cannot delete a department that still has {label}"
                )
        await self.departments.soft_delete(department, deleted_by=actor_id)
