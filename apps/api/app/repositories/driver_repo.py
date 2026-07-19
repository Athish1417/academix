"""Driver data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.driver import Driver
from app.repositories.base import BaseRepository


class DriverRepository(BaseRepository[Driver]):
    model = Driver

    async def get_by_license(
        self, license_number: str, *, institution_id: uuid.UUID
    ) -> Optional[Driver]:
        stmt = select(Driver).where(
            func.lower(Driver.license_number) == license_number.lower(),
            Driver.institution_id == institution_id,
            Driver.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
