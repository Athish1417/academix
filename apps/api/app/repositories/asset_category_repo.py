"""AssetCategory data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.asset_category import AssetCategory
from app.repositories.base import BaseRepository


class AssetCategoryRepository(BaseRepository[AssetCategory]):
    model = AssetCategory

    async def get_by_code(
        self, code: str, *, institution_id: uuid.UUID
    ) -> Optional[AssetCategory]:
        stmt = select(AssetCategory).where(
            func.lower(AssetCategory.code) == code.lower(),
            AssetCategory.institution_id == institution_id,
            AssetCategory.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
