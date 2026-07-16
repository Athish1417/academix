"""Teacher data access."""
from __future__ import annotations

import uuid
from typing import Optional, Sequence

from sqlalchemy import func, select

from app.models.teacher import Teacher
from app.repositories.base import BaseRepository


class TeacherRepository(BaseRepository[Teacher]):
    model = Teacher

    async def get_by_employee_code(
        self, employee_code: str, *, institution_id: uuid.UUID
    ) -> Optional[Teacher]:
        stmt = select(Teacher).where(
            func.lower(Teacher.employee_code) == employee_code.lower(),
            Teacher.institution_id == institution_id,
            Teacher.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()

    async def get_many(
        self, teacher_ids: Sequence[uuid.UUID], *, institution_id: uuid.UUID
    ) -> list[Teacher]:
        if not teacher_ids:
            return []
        stmt = select(Teacher).where(
            Teacher.id.in_(teacher_ids),
            Teacher.institution_id == institution_id,
            Teacher.deleted_at.is_(None),
        )
        return list((await self.db.execute(stmt)).scalars().unique().all())
