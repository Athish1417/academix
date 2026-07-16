"""Teacher business logic + tenant/FK rules."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.teacher import Teacher
from app.repositories.department_repo import DepartmentRepository
from app.repositories.teacher_repo import TeacherRepository
from app.repositories.user_repo import UserRepository
from app.schemas.teacher import TeacherCreate, TeacherUpdate

_SEARCH_FIELDS = ("first_name", "last_name", "employee_code", "email")


class TeacherService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.teachers = TeacherRepository(db)
        self.departments = DepartmentRepository(db)
        self.users = UserRepository(db)

    async def list_teachers(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        department_id: Optional[uuid.UUID] = None,
        status: Optional[str] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Teacher], int]:
        rows, total = await self.teachers.list_and_count(
            institution_id=institution_id,
            filters={
                "department_id": department_id,
                "status": status,
                "is_active": is_active,
            },
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_teacher(
        self, teacher_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Teacher:
        teacher = await self.teachers.get(teacher_id, institution_id=institution_id)
        if teacher is None:
            raise NotFoundException("Teacher not found")
        return teacher

    async def _validate_refs(
        self,
        *,
        department_id: Optional[uuid.UUID],
        user_id: Optional[uuid.UUID],
        institution_id: uuid.UUID,
    ) -> None:
        if department_id is not None:
            if await self.departments.get(
                department_id, institution_id=institution_id
            ) is None:
                raise ValidationException(
                    "Unknown department_id",
                    details=[
                        {"field": "department_id", "message": "Unknown department id"}
                    ],
                )
        if user_id is not None:
            if await self.users.get(user_id, institution_id=institution_id) is None:
                raise ValidationException(
                    "Unknown user_id",
                    details=[{"field": "user_id", "message": "Unknown user id"}],
                )

    async def create_teacher(
        self,
        payload: TeacherCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Teacher:
        if await self.teachers.get_by_employee_code(
            payload.employee_code, institution_id=institution_id
        ):
            raise ConflictException("A teacher with this employee code already exists")
        await self._validate_refs(
            department_id=payload.department_id,
            user_id=payload.user_id,
            institution_id=institution_id,
        )

        teacher = Teacher(
            employee_code=payload.employee_code,
            first_name=payload.first_name,
            last_name=payload.last_name,
            email=payload.email,
            phone=payload.phone,
            gender=payload.gender.value if payload.gender else None,
            date_of_birth=payload.date_of_birth,
            date_of_joining=payload.date_of_joining,
            qualification=payload.qualification,
            designation=payload.designation,
            status=payload.status.value,
            address=payload.address,
            department_id=payload.department_id,
            user_id=payload.user_id,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.teachers.add(teacher)
        return await self.get_teacher(teacher.id, institution_id=institution_id)

    async def update_teacher(
        self,
        teacher_id: uuid.UUID,
        payload: TeacherUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Teacher:
        teacher = await self.get_teacher(teacher_id, institution_id=institution_id)

        if (
            payload.employee_code is not None
            and payload.employee_code.lower() != teacher.employee_code.lower()
        ):
            if await self.teachers.get_by_employee_code(
                payload.employee_code, institution_id=institution_id
            ):
                raise ConflictException(
                    "A teacher with this employee code already exists"
                )
            teacher.employee_code = payload.employee_code

        await self._validate_refs(
            department_id=payload.department_id,
            user_id=payload.user_id,
            institution_id=institution_id,
        )

        for field in (
            "first_name",
            "last_name",
            "email",
            "phone",
            "date_of_birth",
            "date_of_joining",
            "qualification",
            "designation",
            "address",
            "department_id",
            "user_id",
            "is_active",
        ):
            value = getattr(payload, field)
            if value is not None:
                setattr(teacher, field, value)
        if payload.gender is not None:
            teacher.gender = payload.gender.value
        if payload.status is not None:
            teacher.status = payload.status.value

        teacher.updated_by = actor_id
        await self.db.flush()
        return await self.get_teacher(teacher.id, institution_id=institution_id)

    async def delete_teacher(
        self,
        teacher_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        teacher = await self.get_teacher(teacher_id, institution_id=institution_id)
        await self.teachers.soft_delete(teacher, deleted_by=actor_id)
