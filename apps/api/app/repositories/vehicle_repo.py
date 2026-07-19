"""Vehicle data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.vehicle import Vehicle
from app.repositories.base import BaseRepository


class VehicleRepository(BaseRepository[Vehicle]):
    model = Vehicle

    async def get_by_registration(
        self, registration_number: str, *, institution_id: uuid.UUID
    ) -> Optional[Vehicle]:
        stmt = select(Vehicle).where(
            func.lower(Vehicle.registration_number) == registration_number.lower(),
            Vehicle.institution_id == institution_id,
            Vehicle.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
