"""Exam business logic: unique code + type/year/term/program/grade-scale FK rules."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.exam import Exam
from app.repositories.academic_year_repo import AcademicYearRepository
from app.repositories.exam_repo import ExamRepository
from app.repositories.exam_type_repo import ExamTypeRepository
from app.repositories.grade_scale_repo import GradeScaleRepository
from app.repositories.program_repo import ProgramRepository
from app.repositories.term_repo import TermRepository
from app.schemas.exam import ExamCreate, ExamUpdate

_SEARCH_FIELDS = ("name", "code")


class ExamService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.exams = ExamRepository(db)
        self.exam_types = ExamTypeRepository(db)
        self.years = AcademicYearRepository(db)
        self.terms = TermRepository(db)
        self.programs = ProgramRepository(db)
        self.grade_scales = GradeScaleRepository(db)

    async def list_exams(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        status: Optional[str] = None,
        exam_type_id: Optional[uuid.UUID] = None,
        academic_year_id: Optional[uuid.UUID] = None,
        program_id: Optional[uuid.UUID] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Exam], int]:
        rows, total = await self.exams.list_and_count(
            institution_id=institution_id,
            filters={
                "status": status,
                "exam_type_id": exam_type_id,
                "academic_year_id": academic_year_id,
                "program_id": program_id,
                "is_active": is_active,
            },
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_exam(
        self, exam_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Exam:
        exam = await self.exams.get(exam_id, institution_id=institution_id)
        if exam is None:
            raise NotFoundException("Exam not found")
        return exam

    async def _require_exam_type(
        self, exam_type_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        if await self.exam_types.get(exam_type_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown exam_type_id",
                details=[{"field": "exam_type_id", "message": "Unknown exam type id"}],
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

    async def _validate_term(
        self, term_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if term_id is None:
            return
        if await self.terms.get(term_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown term_id",
                details=[{"field": "term_id", "message": "Unknown term id"}],
            )

    async def _validate_program(
        self, program_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if program_id is None:
            return
        if await self.programs.get(program_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown program_id",
                details=[{"field": "program_id", "message": "Unknown program id"}],
            )

    async def _validate_grade_scale(
        self, grade_scale_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if grade_scale_id is None:
            return
        if await self.grade_scales.get(grade_scale_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown grade_scale_id",
                details=[
                    {"field": "grade_scale_id", "message": "Unknown grade scale id"}
                ],
            )

    async def create_exam(
        self,
        payload: ExamCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Exam:
        if await self.exams.get_by_code(payload.code, institution_id=institution_id):
            raise ConflictException("An exam with this code already exists")
        await self._require_exam_type(payload.exam_type_id, institution_id=institution_id)
        await self._validate_academic_year(
            payload.academic_year_id, institution_id=institution_id
        )
        await self._validate_term(payload.term_id, institution_id=institution_id)
        await self._validate_program(payload.program_id, institution_id=institution_id)
        await self._validate_grade_scale(
            payload.grade_scale_id, institution_id=institution_id
        )

        exam = Exam(
            name=payload.name,
            code=payload.code,
            description=payload.description,
            exam_type_id=payload.exam_type_id,
            academic_year_id=payload.academic_year_id,
            term_id=payload.term_id,
            program_id=payload.program_id,
            grade_scale_id=payload.grade_scale_id,
            start_date=payload.start_date,
            end_date=payload.end_date,
            status=payload.status.value,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.exams.add(exam)
        return await self.get_exam(exam.id, institution_id=institution_id)

    async def update_exam(
        self,
        exam_id: uuid.UUID,
        payload: ExamUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Exam:
        exam = await self.get_exam(exam_id, institution_id=institution_id)

        if payload.code is not None and payload.code.lower() != exam.code.lower():
            if await self.exams.get_by_code(payload.code, institution_id=institution_id):
                raise ConflictException("An exam with this code already exists")
            exam.code = payload.code
        if payload.name is not None:
            exam.name = payload.name
        if payload.description is not None:
            exam.description = payload.description
        if payload.exam_type_id is not None:
            await self._require_exam_type(
                payload.exam_type_id, institution_id=institution_id
            )
            exam.exam_type_id = payload.exam_type_id
        if payload.academic_year_id is not None:
            await self._validate_academic_year(
                payload.academic_year_id, institution_id=institution_id
            )
            exam.academic_year_id = payload.academic_year_id
        if payload.term_id is not None:
            await self._validate_term(payload.term_id, institution_id=institution_id)
            exam.term_id = payload.term_id
        if payload.program_id is not None:
            await self._validate_program(
                payload.program_id, institution_id=institution_id
            )
            exam.program_id = payload.program_id
        if payload.grade_scale_id is not None:
            await self._validate_grade_scale(
                payload.grade_scale_id, institution_id=institution_id
            )
            exam.grade_scale_id = payload.grade_scale_id
        if payload.start_date is not None:
            exam.start_date = payload.start_date
        if payload.end_date is not None:
            exam.end_date = payload.end_date
        if payload.status is not None:
            exam.status = payload.status.value
        if payload.is_active is not None:
            exam.is_active = payload.is_active

        exam.updated_by = actor_id
        await self.db.flush()
        return await self.get_exam(exam.id, institution_id=institution_id)

    async def delete_exam(
        self,
        exam_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        exam = await self.get_exam(exam_id, institution_id=institution_id)
        await self.exams.soft_delete(exam, deleted_by=actor_id)
