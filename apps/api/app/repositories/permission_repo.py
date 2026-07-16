"""Permission data access (global catalog)."""
from __future__ import annotations

import uuid
from typing import Optional, Sequence

from sqlalchemy import select

from app.models.permission import Permission
from app.repositories.base import BaseRepository


class PermissionRepository(BaseRepository[Permission]):
    model = Permission

    async def list_all(self) -> list[Permission]:
        stmt = select(Permission).order_by(Permission.resource, Permission.action)
        return list((await self.db.execute(stmt)).scalars().all())

    async def get_by_code(self, code: str) -> Optional[Permission]:
        stmt = select(Permission).where(Permission.code == code)
        return (await self.db.execute(stmt)).scalars().first()

    async def get_many(self, permission_ids: Sequence[uuid.UUID]) -> list[Permission]:
        if not permission_ids:
            return []
        stmt = select(Permission).where(Permission.id.in_(permission_ids))
        return list((await self.db.execute(stmt)).scalars().unique().all())
