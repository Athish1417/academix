"""Exam model — an examination event of a given type in an academic year."""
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
    from app.models.academic_year import AcademicYear
    from app.models.exam_type import ExamType
    from app.models.grade_scale import GradeScale
    from app.models.program import Program
    from app.models.term import Term


class Exam(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "exams"
    __table_args__ = (
        UniqueConstraint("institution_id", "code", name="uq_exam_institution_code"),
    )

    name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    code: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    exam_type_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("exam_types.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    academic_year_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True, index=True
    )
    term_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("terms.id", ondelete="SET NULL"), nullable=True, index=True
    )
    program_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("programs.id", ondelete="SET NULL"), nullable=True, index=True
    )
    grade_scale_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("grade_scales.id", ondelete="SET NULL"), nullable=True, index=True
    )
    start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    # draft / scheduled / ongoing / completed / published
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="draft")

    exam_type: Mapped["ExamType"] = relationship(
        "ExamType", foreign_keys=[exam_type_id], lazy="selectin"
    )
    academic_year: Mapped["AcademicYear | None"] = relationship(
        "AcademicYear", foreign_keys=[academic_year_id], lazy="selectin"
    )
    term: Mapped["Term | None"] = relationship(
        "Term", foreign_keys=[term_id], lazy="selectin"
    )
    program: Mapped["Program | None"] = relationship(
        "Program", foreign_keys=[program_id], lazy="selectin"
    )
    grade_scale: Mapped["GradeScale | None"] = relationship(
        "GradeScale", foreign_keys=[grade_scale_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Exam {self.code!r}>"
