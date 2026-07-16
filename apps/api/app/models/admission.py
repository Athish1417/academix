"""Admission model — an application moving through a review/enrollment pipeline."""
from __future__ import annotations

import uuid
from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Date, ForeignKey, String, UniqueConstraint, Uuid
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
    from app.models.program import Program
    from app.models.student import Student


class Admission(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "admissions"
    __table_args__ = (
        UniqueConstraint(
            "institution_id", "application_number", name="uq_admission_institution_appno"
        ),
    )

    application_number: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    first_name: Mapped[str] = mapped_column(String(120), nullable=False)
    last_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    phone: Mapped[str | None] = mapped_column(String(50), nullable=True)
    gender: Mapped[str | None] = mapped_column(String(32), nullable=True)
    date_of_birth: Mapped[date | None] = mapped_column(Date, nullable=True)
    parent_name: Mapped[str | None] = mapped_column(String(240), nullable=True)
    parent_phone: Mapped[str | None] = mapped_column(String(50), nullable=True)
    # submitted / under_review / approved / rejected / enrolled / cancelled
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="submitted")
    applied_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    decision_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    decision_notes: Mapped[str | None] = mapped_column(String(500), nullable=True)
    program_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("programs.id", ondelete="SET NULL"), nullable=True, index=True
    )
    # Set when the application is enrolled and a Student record is created.
    student_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("students.id", ondelete="SET NULL"), nullable=True, index=True
    )

    program: Mapped["Program | None"] = relationship(
        "Program", foreign_keys=[program_id], lazy="selectin"
    )
    student: Mapped["Student | None"] = relationship(
        "Student", foreign_keys=[student_id], lazy="selectin"
    )

    @property
    def applicant_name(self) -> str:
        return f"{self.first_name} {self.last_name}".strip()

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Admission {self.application_number!r}>"
