"""Subject business logic + tenant/FK rules."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.subject import Subject
from app.repositories.course_repo import CourseRepository
from app.repositories.department_repo import DepartmentRepository
from app.repositories.subject_repo import SubjectRepository
from app.schemas.subject import SubjectCreate, SubjectUpdate

_SEARCH_FIELDS = ("name", "code")


class SubjectService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.subjects = SubjectRepository(db)
        self.departments = DepartmentRepository(db)
        self.courses = CourseRepository(db)

    async def list_subjects(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        department_id: Optional[uuid.UUID] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Subject], int]:
        rows, total = await self.subjects.list_and_count(
            institution_id=institution_id,
            filters={"department_id": department_id, "is_active": is_active},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_subject(
        self, subject_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Subject:
        subject = await self.subjects.get(subject_id, institution_id=institution_id)
        if subject is None:
            raise NotFoundException("Subject not found")
        return subject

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

    async def create_subject(
        self,
        payload: SubjectCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Subject:
        if await self.subjects.get_by_code(payload.code, institution_id=institution_id):
            raise ConflictException("A subject with this code already exists")
        await self._validate_department(
            payload.department_id, institution_id=institution_id
        )

        subject = Subject(
            name=payload.name,
            code=payload.code,
            description=payload.description,
            credit_hours=payload.credit_hours,
            department_id=payload.department_id,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.subjects.add(subject)
        return await self.get_subject(subject.id, institution_id=institution_id)

    async def update_subject(
        self,
        subject_id: uuid.UUID,
        payload: SubjectUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Subject:
        subject = await self.get_subject(subject_id, institution_id=institution_id)

        if payload.code is not None and payload.code.lower() != subject.code.lower():
            if await self.subjects.get_by_code(
                payload.code, institution_id=institution_id
            ):
                raise ConflictException("A subject with this code already exists")
            subject.code = payload.code
        if payload.name is not None:
            subject.name = payload.name
        if payload.description is not None:
            subject.description = payload.description
        if payload.credit_hours is not None:
            subject.credit_hours = payload.credit_hours
        if payload.department_id is not None:
            await self._validate_department(
                payload.department_id, institution_id=institution_id
            )
            subject.department_id = payload.department_id
        if payload.is_active is not None:
            subject.is_active = payload.is_active

        subject.updated_by = actor_id
        await self.db.flush()
        return await self.get_subject(subject.id, institution_id=institution_id)

    async def delete_subject(
        self,
        subject_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        subject = await self.get_subject(subject_id, institution_id=institution_id)
        course_count = await self.courses.count(
            institution_id=institution_id, filters={"subject_id": subject_id}
        )
        if course_count > 0:
            raise ConflictException(
                "Cannot delete a subject that is still used by courses"
            )
        await self.subjects.soft_delete(subject, deleted_by=actor_id)
