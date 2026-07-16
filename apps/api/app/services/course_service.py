"""Course business logic: program/subject FK rules + teacher assignment."""
from __future__ import annotations

import uuid
from typing import Optional, Sequence

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.course import Course
from app.models.teacher import Teacher
from app.repositories.course_repo import CourseRepository
from app.repositories.program_repo import ProgramRepository
from app.repositories.subject_repo import SubjectRepository
from app.repositories.teacher_repo import TeacherRepository
from app.schemas.course import CourseCreate, CourseUpdate

_SEARCH_FIELDS = ("name", "code")


class CourseService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.courses = CourseRepository(db)
        self.programs = ProgramRepository(db)
        self.subjects = SubjectRepository(db)
        self.teachers = TeacherRepository(db)

    async def list_courses(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        program_id: Optional[uuid.UUID] = None,
        subject_id: Optional[uuid.UUID] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Course], int]:
        rows, total = await self.courses.list_and_count(
            institution_id=institution_id,
            filters={
                "program_id": program_id,
                "subject_id": subject_id,
                "is_active": is_active,
            },
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_course(
        self, course_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Course:
        course = await self.courses.get(course_id, institution_id=institution_id)
        if course is None:
            raise NotFoundException("Course not found")
        return course

    async def _require_program(
        self, program_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        if await self.programs.get(program_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown program_id",
                details=[{"field": "program_id", "message": "Unknown program id"}],
            )

    async def _require_subject(
        self, subject_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        if await self.subjects.get(subject_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown subject_id",
                details=[{"field": "subject_id", "message": "Unknown subject id"}],
            )

    async def _resolve_teachers(
        self, teacher_ids: Sequence[uuid.UUID], *, institution_id: uuid.UUID
    ) -> list[Teacher]:
        teachers = await self.teachers.get_many(
            teacher_ids, institution_id=institution_id
        )
        if len(teachers) != len(set(teacher_ids)):
            raise ValidationException(
                "One or more teacher_ids are invalid",
                details=[{"field": "teacher_ids", "message": "Unknown teacher id"}],
            )
        return teachers

    async def create_course(
        self,
        payload: CourseCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Course:
        if await self.courses.get_by_code(payload.code, institution_id=institution_id):
            raise ConflictException("A course with this code already exists")
        await self._require_program(payload.program_id, institution_id=institution_id)
        await self._require_subject(payload.subject_id, institution_id=institution_id)
        teachers = await self._resolve_teachers(
            payload.teacher_ids, institution_id=institution_id
        )

        course = Course(
            name=payload.name,
            code=payload.code,
            description=payload.description,
            credits=payload.credits,
            program_id=payload.program_id,
            subject_id=payload.subject_id,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        course.teachers = teachers
        await self.courses.add(course)
        return await self.get_course(course.id, institution_id=institution_id)

    async def update_course(
        self,
        course_id: uuid.UUID,
        payload: CourseUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Course:
        course = await self.get_course(course_id, institution_id=institution_id)

        if payload.code is not None and payload.code.lower() != course.code.lower():
            if await self.courses.get_by_code(
                payload.code, institution_id=institution_id
            ):
                raise ConflictException("A course with this code already exists")
            course.code = payload.code
        if payload.name is not None:
            course.name = payload.name
        if payload.description is not None:
            course.description = payload.description
        if payload.credits is not None:
            course.credits = payload.credits
        if payload.program_id is not None:
            await self._require_program(
                payload.program_id, institution_id=institution_id
            )
            course.program_id = payload.program_id
        if payload.subject_id is not None:
            await self._require_subject(
                payload.subject_id, institution_id=institution_id
            )
            course.subject_id = payload.subject_id
        if payload.teacher_ids is not None:
            course.teachers = await self._resolve_teachers(
                payload.teacher_ids, institution_id=institution_id
            )
        if payload.is_active is not None:
            course.is_active = payload.is_active

        course.updated_by = actor_id
        await self.db.flush()
        return await self.get_course(course.id, institution_id=institution_id)

    async def delete_course(
        self,
        course_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        course = await self.get_course(course_id, institution_id=institution_id)
        await self.courses.soft_delete(course, deleted_by=actor_id)
