"""Fee installment — a scheduled portion of a student fee assignment."""
from __future__ import annotations

import uuid
from datetime import date

from sqlalchemy import Date, Float, ForeignKey, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import (
    AuditMixin,
    Base,
    SoftDeleteMixin,
    TenantMixin,
    TimestampMixin,
    UUIDMixin,
)


class FeeInstallment(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "fee_installments"

    student_fee_assignment_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("student_fee_assignments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    label: Mapped[str | None] = mapped_column(String(120), nullable=True)
    due_date: Mapped[date | None] = mapped_column(Date, nullable=True, index=True)
    amount: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    # unpaid / partial / paid / overdue
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="unpaid")

    def __repr__(self) -> str:  # pragma: no cover
        return f"<FeeInstallment {self.amount} due={self.due_date}>"
