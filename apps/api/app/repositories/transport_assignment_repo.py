"""Transport assignment data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import select

from app.models.transport_assignment import TransportAssignment
from app.repositories.base import BaseRepository


class TransportAssignmentRepository(BaseRepository[TransportAssignment]):
    model = TransportAssignment

    async def active_for_student(
        self, student_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Optional[TransportAssignment]:
        stmt = select(TransportAssignment).where(
            TransportAssignment.student_id == student_id,
            TransportAssignment.institution_id == institution_id,
            TransportAssignment.status == "active",
            TransportAssignment.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
