"""Marks business logic: entry, grade calculation, and report cards."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.exam_schedule import ExamSchedule
from app.models.grade_scale import GradeScale
from app.models.mark import Mark
from app.repositories.exam_repo import ExamRepository
from app.repositories.exam_schedule_repo import ExamScheduleRepository
from app.repositories.grade_scale_repo import GradeScaleRepository
from app.repositories.mark_repo import MarkRepository
from app.repositories.student_repo import StudentRepository
from app.schemas.academics import StudentBrief
from app.schemas.mark import MarksBulkEntry, ReportCard, ReportSubjectRow
from app.services.grade_scale_service import grade_for_percent


class MarkService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.marks = MarkRepository(db)
        self.schedules = ExamScheduleRepository(db)
        self.exams = ExamRepository(db)
        self.students = StudentRepository(db)
        self.grade_scales = GradeScaleRepository(db)

    async def list_marks(
        self, *, institution_id: uuid.UUID, params: PageParams,
        exam_schedule_id: Optional[uuid.UUID] = None,
        student_id: Optional[uuid.UUID] = None,
    ) -> tuple[list[Mark], int]:
        rows, total = await self.marks.list_and_count(
            institution_id=institution_id,
            filters={"exam_schedule_id": exam_schedule_id, "student_id": student_id},
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_mark(self, mark_id: uuid.UUID, *, institution_id: uuid.UUID) -> Mark:
        mark = await self.marks.get(mark_id, institution_id=institution_id)
        if mark is None:
            raise NotFoundException("Mark not found")
        return mark

    async def _resolve_scale(
        self, schedule: ExamSchedule, *, institution_id: uuid.UUID
    ) -> Optional[GradeScale]:
        exam = schedule.exam
        if exam is not None and exam.grade_scale is not None:
            return exam.grade_scale
        return await self.grade_scales.get_default(institution_id=institution_id)

    async def enter_marks(
        self, payload: MarksBulkEntry, *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> list[Mark]:
        schedule = await self.schedules.get(
            payload.exam_schedule_id, institution_id=institution_id
        )
        if schedule is None:
            raise ValidationException(
                "Unknown exam_schedule_id",
                details=[{"field": "exam_schedule_id", "message": "Unknown schedule"}],
            )
        scale = await self._resolve_scale(schedule, institution_id=institution_id)
        max_marks = schedule.max_marks or 100.0

        result_ids: list[uuid.UUID] = []
        for entry in payload.entries:
            if await self.students.get(entry.student_id, institution_id=institution_id) is None:
                raise ValidationException(
                    "One or more student_ids are invalid",
                    details=[{"field": "student_id", "message": "Unknown student id"}],
                )
            if entry.marks_obtained is not None and entry.marks_obtained > max_marks:
                raise ValidationException(
                    "marks_obtained exceeds max_marks",
                    details=[{"field": "marks_obtained", "message": f"must be <= {max_marks}"}],
                )
            grade, grade_point = (None, None)
            if not entry.is_absent and entry.marks_obtained is not None and max_marks > 0:
                percent = entry.marks_obtained / max_marks * 100.0
                grade, grade_point = grade_for_percent(scale, percent)

            existing = await self.marks.get_for(
                institution_id=institution_id,
                exam_schedule_id=schedule.id,
                student_id=entry.student_id,
            )
            if existing is not None:
                existing.marks_obtained = entry.marks_obtained
                existing.is_absent = entry.is_absent
                existing.grade = grade
                existing.grade_point = grade_point
                existing.remarks = entry.remarks
                existing.updated_by = actor_id
                result_ids.append(existing.id)
            else:
                mark = Mark(
                    exam_schedule_id=schedule.id,
                    student_id=entry.student_id,
                    marks_obtained=entry.marks_obtained,
                    is_absent=entry.is_absent,
                    grade=grade,
                    grade_point=grade_point,
                    remarks=entry.remarks,
                    institution_id=institution_id,
                    created_by=actor_id,
                    updated_by=actor_id,
                )
                self.db.add(mark)
                await self.db.flush()
                result_ids.append(mark.id)
        await self.db.flush()
        return [await self.get_mark(mid, institution_id=institution_id) for mid in result_ids]

    async def delete_mark(
        self, mark_id: uuid.UUID, *, institution_id: uuid.UUID, actor_id: uuid.UUID
    ) -> None:
        mark = await self.get_mark(mark_id, institution_id=institution_id)
        await self.marks.soft_delete(mark, deleted_by=actor_id)

    async def report_card(
        self, *, exam_id: uuid.UUID, student_id: uuid.UUID, institution_id: uuid.UUID
    ) -> ReportCard:
        exam = await self.exams.get(exam_id, institution_id=institution_id)
        if exam is None:
            raise NotFoundException("Exam not found")
        student = await self.students.get(student_id, institution_id=institution_id)
        if student is None:
            raise NotFoundException("Student not found")

        schedules = await self.schedules.list_for_exam(exam_id, institution_id=institution_id)
        marks = await self.marks.list_for_student_exam(
            institution_id=institution_id, exam_id=exam_id, student_id=student_id
        )
        marks_by_schedule = {m.exam_schedule_id: m for m in marks}
        scale = exam.grade_scale or await self.grade_scales.get_default(
            institution_id=institution_id
        )

        rows: list[ReportSubjectRow] = []
        total_max = 0.0
        total_obtained = 0.0
        has_missing = False
        all_passed = True

        for sch in schedules:
            mark = marks_by_schedule.get(sch.id)
            total_max += sch.max_marks or 0.0
            obtained = None
            is_absent = False
            grade = None
            grade_point = None
            passed = False
            if mark is None:
                has_missing = True
            else:
                is_absent = mark.is_absent
                obtained = mark.marks_obtained
                grade = mark.grade
                grade_point = mark.grade_point
                if not is_absent and obtained is not None:
                    total_obtained += obtained
                    passed = obtained >= (sch.pass_marks or 0.0)
                if is_absent or obtained is None or not passed:
                    all_passed = False
            rows.append(
                ReportSubjectRow(
                    subject_id=sch.subject_id,
                    subject_name=sch.subject.name if sch.subject else "",
                    max_marks=sch.max_marks,
                    pass_marks=sch.pass_marks,
                    marks_obtained=obtained,
                    is_absent=is_absent,
                    grade=grade,
                    grade_point=grade_point,
                    passed=passed,
                )
            )

        percentage = (total_obtained / total_max * 100.0) if total_max > 0 else 0.0
        overall_grade, _ = grade_for_percent(scale, percentage)
        if not schedules or has_missing:
            result = "incomplete"
        else:
            result = "pass" if all_passed else "fail"

        return ReportCard(
            exam_id=exam.id,
            exam_name=exam.name,
            student=StudentBrief.model_validate(student),
            subjects=rows,
            total_max=round(total_max, 2),
            total_obtained=round(total_obtained, 2),
            percentage=round(percentage, 2),
            overall_grade=overall_grade,
            result=result,
        )
