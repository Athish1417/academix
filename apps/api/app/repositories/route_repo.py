"""Route data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.route import Route
from app.repositories.base import BaseRepository


class RouteRepository(BaseRepository[Route]):
    model = Route

    async def get_by_code(
        self, code: str, *, institution_id: uuid.UUID
    ) -> Optional[Route]:
        stmt = select(Route).where(
            func.lower(Route.code) == code.lower(),
            Route.institution_id == institution_id,
            Route.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
