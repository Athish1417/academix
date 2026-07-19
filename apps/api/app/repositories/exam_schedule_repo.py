"""Exam schedule data access."""
from __future__ import annotations

import uuid
from typing import Sequence

from sqlalchemy import select

from app.models.exam_schedule import ExamSchedule
from app.repositories.base import BaseRepository


class ExamScheduleRepository(BaseRepository[ExamSchedule]):
    model = ExamSchedule

    async def list_for_exam(
        self, exam_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> list[ExamSchedule]:
        stmt = select(ExamSchedule).where(
            ExamSchedule.exam_id == exam_id,
            ExamSchedule.institution_id == institution_id,
            ExamSchedule.deleted_at.is_(None),
        )
        rows: Sequence = (await self.db.execute(stmt)).scalars().unique().all()
        return list(rows)
