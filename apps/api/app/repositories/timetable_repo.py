"""Timetable slot data access (incl. conflict detection)."""
from __future__ import annotations

import uuid
from datetime import time
from typing import Optional

from sqlalchemy import or_, select

from app.models.timetable_slot import TimetableSlot
from app.repositories.base import BaseRepository


class TimetableRepository(BaseRepository[TimetableSlot]):
    model = TimetableSlot

    async def find_conflicts(
        self,
        *,
        institution_id: uuid.UUID,
        day_of_week: int,
        start_time: time,
        end_time: time,
        section_id: uuid.UUID,
        teacher_id: Optional[uuid.UUID] = None,
        room_id: Optional[uuid.UUID] = None,
        exclude_id: Optional[uuid.UUID] = None,
    ) -> list[TimetableSlot]:
        """Return slots on the same day whose time overlaps and whose section,
        teacher, or room collides with the given slot."""
        # Overlap: existing.start < new.end AND existing.end > new.start.
        stmt = select(TimetableSlot).where(
            TimetableSlot.institution_id == institution_id,
            TimetableSlot.deleted_at.is_(None),
            TimetableSlot.day_of_week == day_of_week,
            TimetableSlot.start_time < end_time,
            TimetableSlot.end_time > start_time,
        )
        collisions = [TimetableSlot.section_id == section_id]
        if teacher_id is not None:
            collisions.append(TimetableSlot.teacher_id == teacher_id)
        if room_id is not None:
            collisions.append(TimetableSlot.room_id == room_id)
        stmt = stmt.where(or_(*collisions))
        if exclude_id is not None:
            stmt = stmt.where(TimetableSlot.id != exclude_id)
        return list((await self.db.execute(stmt)).scalars().unique().all())
