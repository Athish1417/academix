"""Fee category data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.fee_category import FeeCategory
from app.repositories.base import BaseRepository


class FeeCategoryRepository(BaseRepository[FeeCategory]):
    model = FeeCategory

    async def get_by_code(
        self, code: str, *, institution_id: uuid.UUID
    ) -> Optional[FeeCategory]:
        stmt = select(FeeCategory).where(
            func.lower(FeeCategory.code) == code.lower(),
            FeeCategory.institution_id == institution_id,
            FeeCategory.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
