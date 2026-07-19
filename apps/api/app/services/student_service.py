"""Student business logic + tenant/FK rules + parent linking."""
from __future__ import annotations

import uuid
from typing import Optional, Sequence

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.student import Student
from app.repositories.parent_repo import ParentRepository
from app.repositories.program_repo import ProgramRepository
from app.repositories.section_repo import SectionRepository
from app.repositories.student_repo import StudentRepository
from app.repositories.user_repo import UserRepository
from app.schemas.student import StudentCreate, StudentUpdate

_SEARCH_FIELDS = ("first_name", "last_name", "admission_number", "email")


class StudentService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.students = StudentRepository(db)
        self.programs = ProgramRepository(db)
        self.sections = SectionRepository(db)
        self.parents = ParentRepository(db)
        self.users = UserRepository(db)

    async def list_students(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        program_id: Optional[uuid.UUID] = None,
        enrollment_status: Optional[str] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Student], int]:
        rows, total = await self.students.list_and_count(
            institution_id=institution_id,
            filters={
                "program_id": program_id,
                "enrollment_status": enrollment_status,
                "is_active": is_active,
            },
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_student(
        self, student_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Student:
        student = await self.students.get(student_id, institution_id=institution_id)
        if student is None:
            raise NotFoundException("Student not found")
        return student

    async def _validate_refs(
        self,
        *,
        program_id: Optional[uuid.UUID],
        user_id: Optional[uuid.UUID],
        section_id: Optional[uuid.UUID] = None,
        institution_id: uuid.UUID,
    ) -> None:
        if program_id is not None:
            if await self.programs.get(program_id, institution_id=institution_id) is None:
                raise ValidationException(
                    "Unknown program_id",
                    details=[{"field": "program_id", "message": "Unknown program id"}],
                )
        if section_id is not None:
            if await self.sections.get(section_id, institution_id=institution_id) is None:
                raise ValidationException(
                    "Unknown section_id",
                    details=[{"field": "section_id", "message": "Unknown section id"}],
                )
        if user_id is not None:
            if await self.users.get(user_id, institution_id=institution_id) is None:
                raise ValidationException(
                    "Unknown user_id",
                    details=[{"field": "user_id", "message": "Unknown user id"}],
                )

    async def _validate_parents(
        self, parent_ids: Sequence[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        for parent_id in parent_ids:
            if await self.parents.get(parent_id, institution_id=institution_id) is None:
                raise ValidationException(
                    "One or more parent_ids are invalid",
                    details=[{"field": "parent_ids", "message": "Unknown parent id"}],
                )

    async def create_student(
        self,
        payload: StudentCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Student:
        if await self.students.get_by_admission_number(
            payload.admission_number, institution_id=institution_id
        ):
            raise ConflictException(
                "A student with this admission number already exists"
            )
        await self._validate_refs(
            program_id=payload.program_id,
            user_id=payload.user_id,
            section_id=payload.section_id,
            institution_id=institution_id,
        )
        await self._validate_parents(payload.parent_ids, institution_id=institution_id)

        student = Student(
            admission_number=payload.admission_number,
            roll_number=payload.roll_number,
            first_name=payload.first_name,
            last_name=payload.last_name,
            email=payload.email,
            phone=payload.phone,
            gender=payload.gender.value if payload.gender else None,
            date_of_birth=payload.date_of_birth,
            blood_group=payload.blood_group,
            address=payload.address,
            admission_date=payload.admission_date,
            enrollment_status=payload.enrollment_status.value,
            program_id=payload.program_id,
            section_id=payload.section_id,
            user_id=payload.user_id,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.students.add(student)
        if payload.parent_ids:
            await self.students.set_parents(student.id, payload.parent_ids)
            self.db.expire(student, ["parents"])
        return await self.get_student(student.id, institution_id=institution_id)

    async def update_student(
        self,
        student_id: uuid.UUID,
        payload: StudentUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Student:
        student = await self.get_student(student_id, institution_id=institution_id)

        if (
            payload.admission_number is not None
            and payload.admission_number.lower() != student.admission_number.lower()
        ):
            if await self.students.get_by_admission_number(
                payload.admission_number, institution_id=institution_id
            ):
                raise ConflictException(
                    "A student with this admission number already exists"
                )
            student.admission_number = payload.admission_number

        await self._validate_refs(
            program_id=payload.program_id,
            user_id=payload.user_id,
            section_id=payload.section_id,
            institution_id=institution_id,
        )

        for field in (
            "roll_number",
            "first_name",
            "last_name",
            "email",
            "phone",
            "date_of_birth",
            "blood_group",
            "address",
            "admission_date",
            "program_id",
            "section_id",
            "user_id",
            "is_active",
        ):
            value = getattr(payload, field)
            if value is not None:
                setattr(student, field, value)
        if payload.gender is not None:
            student.gender = payload.gender.value
        if payload.enrollment_status is not None:
            student.enrollment_status = payload.enrollment_status.value

        if payload.parent_ids is not None:
            await self._validate_parents(
                payload.parent_ids, institution_id=institution_id
            )
            await self.students.set_parents(student.id, payload.parent_ids)
            self.db.expire(student, ["parents"])

        student.updated_by = actor_id
        await self.db.flush()
        return await self.get_student(student.id, institution_id=institution_id)

    async def delete_student(
        self,
        student_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        student = await self.get_student(student_id, institution_id=institution_id)
        await self.students.soft_delete(student, deleted_by=actor_id)
