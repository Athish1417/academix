"""Hostel bed data access."""
from __future__ import annotations

import uuid

from sqlalchemy import func, select

from app.models.hostel_bed import HostelBed
from app.repositories.base import BaseRepository


class HostelBedRepository(BaseRepository[HostelBed]):
    model = HostelBed

    async def count_available(
        self, hostel_room_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> int:
        """Count beds with status 'available' in the given room."""
        stmt = select(func.count()).select_from(HostelBed).where(
            HostelBed.hostel_room_id == hostel_room_id,
            HostelBed.status == "available",
            HostelBed.institution_id == institution_id,
            HostelBed.deleted_at.is_(None),
        )
        return int((await self.db.execute(stmt)).scalar_one())
