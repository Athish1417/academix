"""Fee installment data access."""
from __future__ import annotations

import uuid

from sqlalchemy import select

from app.models.fee_installment import FeeInstallment
from app.repositories.base import BaseRepository


class FeeInstallmentRepository(BaseRepository[FeeInstallment]):
    model = FeeInstallment

    async def list_for_assignment(
        self, assignment_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> list[FeeInstallment]:
        stmt = (
            select(FeeInstallment)
            .where(
                FeeInstallment.student_fee_assignment_id == assignment_id,
                FeeInstallment.institution_id == institution_id,
                FeeInstallment.deleted_at.is_(None),
            )
            .order_by(FeeInstallment.due_date.asc(), FeeInstallment.created_at.asc())
        )
        return list((await self.db.execute(stmt)).scalars().all())
