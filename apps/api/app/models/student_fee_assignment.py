"""Student fee assignment — a fee structure assigned to a student (with billing source)."""
from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import Float, ForeignKey, String, Uuid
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
    from app.models.academic_year import AcademicYear
    from app.models.concession import Concession
    from app.models.fee_structure import FeeStructure
    from app.models.student import Student


class StudentFeeAssignment(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "student_fee_assignments"

    student_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True
    )
    fee_structure_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("fee_structures.id", ondelete="SET NULL"), nullable=True, index=True
    )
    academic_year_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True, index=True
    )
    concession_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("concessions.id", ondelete="SET NULL"), nullable=True, index=True
    )
    total_amount: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    concession_amount: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    net_amount: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    # pending / partial / paid / overdue / cancelled
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="pending")
    # academic / hostel / transport — where the charge originates (unified billing)
    source_module: Mapped[str] = mapped_column(String(16), nullable=False, default="academic")
    # Soft reference to the originating hostel allocation / transport assignment (no FK).
    source_ref_id: Mapped[uuid.UUID | None] = mapped_column(Uuid, nullable=True, index=True)
    notes: Mapped[str | None] = mapped_column(String(500), nullable=True)

    student: Mapped["Student"] = relationship(
        "Student", foreign_keys=[student_id], lazy="selectin"
    )
    fee_structure: Mapped["FeeStructure | None"] = relationship(
        "FeeStructure", foreign_keys=[fee_structure_id], lazy="selectin"
    )
    academic_year: Mapped["AcademicYear | None"] = relationship(
        "AcademicYear", foreign_keys=[academic_year_id], lazy="selectin"
    )
    concession: Mapped["Concession | None"] = relationship(
        "Concession", foreign_keys=[concession_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<StudentFeeAssignment student={self.student_id} net={self.net_amount}>"
