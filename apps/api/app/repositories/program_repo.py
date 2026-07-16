"""Program data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.program import Program
from app.repositories.base import BaseRepository


class ProgramRepository(BaseRepository[Program]):
    model = Program

    async def get_by_code(
        self, code: str, *, institution_id: uuid.UUID
    ) -> Optional[Program]:
        stmt = select(Program).where(
            func.lower(Program.code) == code.lower(),
            Program.institution_id == institution_id,
            Program.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
