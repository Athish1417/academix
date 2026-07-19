"""Section data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.section import Section
from app.repositories.base import BaseRepository


class SectionRepository(BaseRepository[Section]):
    model = Section

    async def get_by_code(
        self, code: str, *, institution_id: uuid.UUID
    ) -> Optional[Section]:
        stmt = select(Section).where(
            func.lower(Section.code) == code.lower(),
            Section.institution_id == institution_id,
            Section.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
