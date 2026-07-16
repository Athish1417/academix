"""Admission data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.admission import Admission
from app.repositories.base import BaseRepository


class AdmissionRepository(BaseRepository[Admission]):
    model = Admission

    async def get_by_application_number(
        self, application_number: str, *, institution_id: uuid.UUID
    ) -> Optional[Admission]:
        stmt = select(Admission).where(
            func.lower(Admission.application_number) == application_number.lower(),
            Admission.institution_id == institution_id,
            Admission.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
