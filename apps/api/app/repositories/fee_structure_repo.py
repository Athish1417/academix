"""Fee structure data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.fee_structure import FeeStructure
from app.repositories.base import BaseRepository


class FeeStructureRepository(BaseRepository[FeeStructure]):
    model = FeeStructure

    async def get_by_code(
        self, code: str, *, institution_id: uuid.UUID
    ) -> Optional[FeeStructure]:
        stmt = select(FeeStructure).where(
            func.lower(FeeStructure.code) == code.lower(),
            FeeStructure.institution_id == institution_id,
            FeeStructure.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
