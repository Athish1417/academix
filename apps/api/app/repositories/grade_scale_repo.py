"""Grade scale data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select, update

from app.models.grade_scale import GradeScale
from app.repositories.base import BaseRepository


class GradeScaleRepository(BaseRepository[GradeScale]):
    model = GradeScale

    async def get_by_code(
        self, code: str, *, institution_id: uuid.UUID
    ) -> Optional[GradeScale]:
        stmt = select(GradeScale).where(
            func.lower(GradeScale.code) == code.lower(),
            GradeScale.institution_id == institution_id,
            GradeScale.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()

    async def get_default(self, *, institution_id: uuid.UUID) -> Optional[GradeScale]:
        stmt = select(GradeScale).where(
            GradeScale.institution_id == institution_id,
            GradeScale.is_default.is_(True),
            GradeScale.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()

    async def clear_default(
        self, *, institution_id: uuid.UUID, except_id: Optional[uuid.UUID] = None
    ) -> None:
        stmt = (
            update(GradeScale)
            .where(
                GradeScale.institution_id == institution_id,
                GradeScale.is_default.is_(True),
            )
            .values(is_default=False)
        )
        if except_id is not None:
            stmt = stmt.where(GradeScale.id != except_id)
        await self.db.execute(stmt)
