"""Subject data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.subject import Subject
from app.repositories.base import BaseRepository


class SubjectRepository(BaseRepository[Subject]):
    model = Subject

    async def get_by_code(
        self, code: str, *, institution_id: uuid.UUID
    ) -> Optional[Subject]:
        stmt = select(Subject).where(
            func.lower(Subject.code) == code.lower(),
            Subject.institution_id == institution_id,
            Subject.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
