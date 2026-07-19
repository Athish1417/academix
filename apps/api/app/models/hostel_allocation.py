"""Hostel allocation model — assigns a student to a hostel bed."""
from __future__ import annotations

import uuid
from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Date, Float, ForeignKey, String, Uuid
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
    from app.models.hostel_bed import HostelBed
    from app.models.student import Student


class HostelAllocation(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "hostel_allocations"

    student_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True
    )
    hostel_bed_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("hostel_beds.id", ondelete="SET NULL"), nullable=True, index=True
    )
    allocated_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    vacated_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    # active / vacated
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="active")
    fee_amount: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)

    student: Mapped["Student"] = relationship(
        "Student", foreign_keys=[student_id], lazy="selectin"
    )
    hostel_bed: Mapped["HostelBed | None"] = relationship(
        "HostelBed", foreign_keys=[hostel_bed_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<HostelAllocation student={self.student_id} status={self.status!r}>"
