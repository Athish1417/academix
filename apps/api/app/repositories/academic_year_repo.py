"""Academic year data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select, update

from app.models.academic_year import AcademicYear
from app.repositories.base import BaseRepository


class AcademicYearRepository(BaseRepository[AcademicYear]):
    model = AcademicYear

    async def get_by_name(
        self, name: str, *, institution_id: uuid.UUID
    ) -> Optional[AcademicYear]:
        stmt = select(AcademicYear).where(
            func.lower(AcademicYear.name) == name.lower(),
            AcademicYear.institution_id == institution_id,
            AcademicYear.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()

    async def clear_current(
        self, *, institution_id: uuid.UUID, except_id: Optional[uuid.UUID] = None
    ) -> None:
        """Unset is_current on all other years (only one current at a time)."""
        stmt = (
            update(AcademicYear)
            .where(
                AcademicYear.institution_id == institution_id,
                AcademicYear.is_current.is_(True),
            )
            .values(is_current=False)
        )
        if except_id is not None:
            stmt = stmt.where(AcademicYear.id != except_id)
        await self.db.execute(stmt)
