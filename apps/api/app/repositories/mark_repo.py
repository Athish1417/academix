"""Mark data access."""
from __future__ import annotations

import uuid
from typing import Optional, Sequence

from sqlalchemy import select

from app.models.exam_schedule import ExamSchedule
from app.models.mark import Mark
from app.repositories.base import BaseRepository


class MarkRepository(BaseRepository[Mark]):
    model = Mark

    async def get_for(
        self,
        *,
        institution_id: uuid.UUID,
        exam_schedule_id: uuid.UUID,
        student_id: uuid.UUID,
    ) -> Optional[Mark]:
        stmt = select(Mark).where(
            Mark.institution_id == institution_id,
            Mark.exam_schedule_id == exam_schedule_id,
            Mark.student_id == student_id,
            Mark.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()

    async def list_for_student_exam(
        self, *, institution_id: uuid.UUID, exam_id: uuid.UUID, student_id: uuid.UUID
    ) -> list[Mark]:
        """All marks for one student across every schedule in an exam."""
        stmt = (
            select(Mark)
            .join(ExamSchedule, ExamSchedule.id == Mark.exam_schedule_id)
            .where(
                Mark.institution_id == institution_id,
                Mark.student_id == student_id,
                ExamSchedule.exam_id == exam_id,
                Mark.deleted_at.is_(None),
                ExamSchedule.deleted_at.is_(None),
            )
        )
        rows: Sequence = (await self.db.execute(stmt)).scalars().unique().all()
        return list(rows)
