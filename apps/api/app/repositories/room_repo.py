"""Room data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.room import Room
from app.repositories.base import BaseRepository


class RoomRepository(BaseRepository[Room]):
    model = Room

    async def get_by_code(
        self, code: str, *, institution_id: uuid.UUID
    ) -> Optional[Room]:
        stmt = select(Room).where(
            func.lower(Room.code) == code.lower(),
            Room.institution_id == institution_id,
            Room.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
