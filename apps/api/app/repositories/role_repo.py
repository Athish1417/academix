"""Role data access."""
from __future__ import annotations

import uuid
from typing import Optional, Sequence

from sqlalchemy import func, select

from app.models.role import Role
from app.repositories.base import BaseRepository


class RoleRepository(BaseRepository[Role]):
    model = Role

    async def get_by_name(
        self, name: str, *, institution_id: uuid.UUID
    ) -> Optional[Role]:
        stmt = select(Role).where(
            func.lower(Role.name) == name.lower(),
            Role.institution_id == institution_id,
            Role.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()

    async def get_many(
        self, role_ids: Sequence[uuid.UUID], *, institution_id: uuid.UUID
    ) -> list[Role]:
        if not role_ids:
            return []
        stmt = select(Role).where(
            Role.id.in_(role_ids),
            Role.institution_id == institution_id,
            Role.deleted_at.is_(None),
        )
        return list((await self.db.execute(stmt)).scalars().unique().all())
