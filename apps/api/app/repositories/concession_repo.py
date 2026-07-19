"""Concession data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.concession import Concession
from app.repositories.base import BaseRepository


class ConcessionRepository(BaseRepository[Concession]):
    model = Concession

    async def get_by_code(
        self, code: str, *, institution_id: uuid.UUID
    ) -> Optional[Concession]:
        stmt = select(Concession).where(
            func.lower(Concession.code) == code.lower(),
            Concession.institution_id == institution_id,
            Concession.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
