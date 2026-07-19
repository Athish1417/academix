"""Hostel allocation data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import select

from app.models.hostel_allocation import HostelAllocation
from app.repositories.base import BaseRepository


class HostelAllocationRepository(BaseRepository[HostelAllocation]):
    model = HostelAllocation

    async def active_for_student(
        self, student_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Optional[HostelAllocation]:
        """Return the student's active hostel allocation, if any."""
        stmt = select(HostelAllocation).where(
            HostelAllocation.student_id == student_id,
            HostelAllocation.status == "active",
            HostelAllocation.institution_id == institution_id,
            HostelAllocation.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
