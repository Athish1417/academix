"""Hostel building data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.hostel_building import HostelBuilding
from app.repositories.base import BaseRepository


class HostelBuildingRepository(BaseRepository[HostelBuilding]):
    model = HostelBuilding

    async def get_by_code(
        self, code: str, *, institution_id: uuid.UUID
    ) -> Optional[HostelBuilding]:
        stmt = select(HostelBuilding).where(
            func.lower(HostelBuilding.code) == code.lower(),
            HostelBuilding.institution_id == institution_id,
            HostelBuilding.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
