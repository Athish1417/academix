"""Course data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.course import Course
from app.repositories.base import BaseRepository


class CourseRepository(BaseRepository[Course]):
    model = Course

    async def get_by_code(
        self, code: str, *, institution_id: uuid.UUID
    ) -> Optional[Course]:
        stmt = select(Course).where(
            func.lower(Course.code) == code.lower(),
            Course.institution_id == institution_id,
            Course.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
