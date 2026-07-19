"""Asset data access, incl. tag lookup and dashboard aggregates."""
from __future__ import annotations

import uuid
from typing import Optional, Sequence

from sqlalchemy import func, select

from app.models.asset import Asset
from app.repositories.base import BaseRepository


class AssetRepository(BaseRepository[Asset]):
    model = Asset

    async def get_by_tag(
        self, asset_tag: str, *, institution_id: uuid.UUID
    ) -> Optional[Asset]:
        stmt = select(Asset).where(
            func.lower(Asset.asset_tag) == asset_tag.lower(),
            Asset.institution_id == institution_id,
            Asset.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()

    async def status_counts(self, *, institution_id: uuid.UUID) -> dict[str, int]:
        stmt = (
            select(Asset.status, func.count())
            .where(
                Asset.institution_id == institution_id,
                Asset.deleted_at.is_(None),
            )
            .group_by(Asset.status)
        )
        rows: Sequence = (await self.db.execute(stmt)).all()
        return {row[0]: int(row[1]) for row in rows}

    async def total_value(self, *, institution_id: uuid.UUID) -> float:
        stmt = select(func.coalesce(func.sum(Asset.cost), 0.0)).where(
            Asset.institution_id == institution_id,
            Asset.deleted_at.is_(None),
        )
        return float((await self.db.execute(stmt)).scalar_one())
