"""Exam schedule business logic: exam/section/subject/room FK rules."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.exam_schedule import ExamSchedule
from app.repositories.exam_repo import ExamRepository
from app.repositories.exam_schedule_repo import ExamScheduleRepository
from app.repositories.room_repo import RoomRepository
from app.repositories.section_repo import SectionRepository
from app.repositories.subject_repo import SubjectRepository
from app.schemas.exam_schedule import ExamScheduleCreate, ExamScheduleUpdate


class ExamScheduleService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.schedules = ExamScheduleRepository(db)
        self.exams = ExamRepository(db)
        self.sections = SectionRepository(db)
        self.subjects = SubjectRepository(db)
        self.rooms = RoomRepository(db)

    async def list_exam_schedules(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        exam_id: Optional[uuid.UUID] = None,
        section_id: Optional[uuid.UUID] = None,
        subject_id: Optional[uuid.UUID] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[ExamSchedule], int]:
        rows, total = await self.schedules.list_and_count(
            institution_id=institution_id,
            filters={
                "exam_id": exam_id,
                "section_id": section_id,
                "subject_id": subject_id,
                "is_active": is_active,
            },
            search=params.search,
            search_fields=None,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_exam_schedule(
        self, schedule_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> ExamSchedule:
        schedule = await self.schedules.get(schedule_id, institution_id=institution_id)
        if schedule is None:
            raise NotFoundException("Exam schedule not found")
        return schedule

    async def _require_exam(
        self, exam_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        if await self.exams.get(exam_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown exam_id",
                details=[{"field": "exam_id", "message": "Unknown exam id"}],
            )

    async def _require_section(
        self, section_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        if await self.sections.get(section_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown section_id",
                details=[{"field": "section_id", "message": "Unknown section id"}],
            )

    async def _require_subject(
        self, subject_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        if await self.subjects.get(subject_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown subject_id",
                details=[{"field": "subject_id", "message": "Unknown subject id"}],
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

    async def create_exam_schedule(
        self,
        payload: ExamScheduleCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> ExamSchedule:
        await self._require_exam(payload.exam_id, institution_id=institution_id)
        await self._require_section(payload.section_id, institution_id=institution_id)
        await self._require_subject(payload.subject_id, institution_id=institution_id)
        await self._validate_room(payload.room_id, institution_id=institution_id)

        schedule = ExamSchedule(
            exam_id=payload.exam_id,
            section_id=payload.section_id,
            subject_id=payload.subject_id,
            room_id=payload.room_id,
            exam_date=payload.exam_date,
            start_time=payload.start_time,
            end_time=payload.end_time,
            max_marks=payload.max_marks,
            pass_marks=payload.pass_marks,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.schedules.add(schedule)
        return await self.get_exam_schedule(schedule.id, institution_id=institution_id)

    async def update_exam_schedule(
        self,
        schedule_id: uuid.UUID,
        payload: ExamScheduleUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> ExamSchedule:
        schedule = await self.get_exam_schedule(
            schedule_id, institution_id=institution_id
        )

        if payload.section_id is not None:
            await self._require_section(
                payload.section_id, institution_id=institution_id
            )
            schedule.section_id = payload.section_id
        if payload.subject_id is not None:
            await self._require_subject(
                payload.subject_id, institution_id=institution_id
            )
            schedule.subject_id = payload.subject_id
        if payload.room_id is not None:
            await self._validate_room(payload.room_id, institution_id=institution_id)
            schedule.room_id = payload.room_id
        if payload.exam_date is not None:
            schedule.exam_date = payload.exam_date
        if payload.start_time is not None:
            schedule.start_time = payload.start_time
        if payload.end_time is not None:
            schedule.end_time = payload.end_time
        if payload.max_marks is not None:
            schedule.max_marks = payload.max_marks
        if payload.pass_marks is not None:
            schedule.pass_marks = payload.pass_marks
        if payload.is_active is not None:
            schedule.is_active = payload.is_active

        schedule.updated_by = actor_id
        await self.db.flush()
        return await self.get_exam_schedule(schedule.id, institution_id=institution_id)

    async def delete_exam_schedule(
        self,
        schedule_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        schedule = await self.get_exam_schedule(
            schedule_id, institution_id=institution_id
        )
        await self.schedules.soft_delete(schedule, deleted_by=actor_id)
