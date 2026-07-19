"""Fee payment — a payment recorded against a student fee assignment (receipt)."""
from __future__ import annotations

import uuid
from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Date, Float, ForeignKey, String, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import (
    AuditMixin,
    Base,
    SoftDeleteMixin,
    TenantMixin,
    TimestampMixin,
    UUIDMixin,
)

if TYPE_CHECKING:
    from app.models.student_fee_assignment import StudentFeeAssignment


class FeePayment(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "fee_payments"
    __table_args__ = (
        UniqueConstraint(
            "institution_id", "receipt_number", name="uq_feepayment_institution_receipt"
        ),
    )

    student_fee_assignment_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("student_fee_assignments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    installment_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("fee_installments.id", ondelete="SET NULL"), nullable=True, index=True
    )
    amount: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    payment_date: Mapped[date | None] = mapped_column(Date, nullable=True, index=True)
    # cash / card / bank / online / cheque
    method: Mapped[str] = mapped_column(String(16), nullable=False, default="cash")
    reference: Mapped[str | None] = mapped_column(String(120), nullable=True)
    receipt_number: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    # completed / pending / refunded
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="completed")
    notes: Mapped[str | None] = mapped_column(String(500), nullable=True)

    assignment: Mapped["StudentFeeAssignment"] = relationship(
        "StudentFeeAssignment", foreign_keys=[student_fee_assignment_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<FeePayment {self.receipt_number!r} {self.amount}>"
