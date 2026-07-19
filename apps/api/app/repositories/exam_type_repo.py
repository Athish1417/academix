"""Exam type data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.exam_type import ExamType
from app.repositories.base import BaseRepository


class ExamTypeRepository(BaseRepository[ExamType]):
    model = ExamType

    async def get_by_code(
        self, code: str, *, institution_id: uuid.UUID
    ) -> Optional[ExamType]:
        stmt = select(ExamType).where(
            func.lower(ExamType.code) == code.lower(),
            ExamType.institution_id == institution_id,
            ExamType.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
