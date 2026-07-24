"""Department data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.department import Department
from app.repositories.base import BaseRepository


class DepartmentRepository(BaseRepository[Department]):
    model = Department

    async def get_by_code(
        self, code: str, *, institution_id: uuid.UUID
    ) -> Optional[Department]:
        stmt = select(Department).where(
            func.lower(Department.code) == code.lower(),
            Department.institution_id == institution_id,
            Department.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()

    async def get_by_name(
        self, name: str, *, institution_id: uuid.UUID
    ) -> Optional[Department]:
        stmt = select(Department).where(
            func.lower(Department.name) == name.lower(),
            Department.institution_id == institution_id,
            Department.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
