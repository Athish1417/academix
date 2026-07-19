"""Exam data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.exam import Exam
from app.repositories.base import BaseRepository


class ExamRepository(BaseRepository[Exam]):
    model = Exam

    async def get_by_code(
        self, code: str, *, institution_id: uuid.UUID
    ) -> Optional[Exam]:
        stmt = select(Exam).where(
            func.lower(Exam.code) == code.lower(),
            Exam.institution_id == institution_id,
            Exam.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
