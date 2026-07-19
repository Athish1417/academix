"""Vendor data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.vendor import Vendor
from app.repositories.base import BaseRepository


class VendorRepository(BaseRepository[Vendor]):
    model = Vendor

    async def get_by_code(
        self, code: str, *, institution_id: uuid.UUID
    ) -> Optional[Vendor]:
        stmt = select(Vendor).where(
            func.lower(Vendor.code) == code.lower(),
            Vendor.institution_id == institution_id,
            Vendor.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
