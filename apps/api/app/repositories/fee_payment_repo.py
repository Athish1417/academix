"""Fee payment data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.fee_payment import FeePayment
from app.repositories.base import BaseRepository


class FeePaymentRepository(BaseRepository[FeePayment]):
    model = FeePayment

    async def get_by_receipt(
        self, receipt_number: str, *, institution_id: uuid.UUID
    ) -> Optional[FeePayment]:
        stmt = select(FeePayment).where(
            FeePayment.receipt_number == receipt_number,
            FeePayment.institution_id == institution_id,
            FeePayment.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()

    async def list_for_assignment(
        self, assignment_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> list[FeePayment]:
        stmt = (
            select(FeePayment)
            .where(
                FeePayment.student_fee_assignment_id == assignment_id,
                FeePayment.institution_id == institution_id,
                FeePayment.deleted_at.is_(None),
            )
            .order_by(FeePayment.created_at.desc())
        )
        return list((await self.db.execute(stmt)).scalars().all())

    async def sum_paid(
        self, assignment_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> float:
        stmt = select(func.coalesce(func.sum(FeePayment.amount), 0.0)).where(
            FeePayment.student_fee_assignment_id == assignment_id,
            FeePayment.institution_id == institution_id,
            FeePayment.status == "completed",
            FeePayment.deleted_at.is_(None),
        )
        return float((await self.db.execute(stmt)).scalar_one())
