"""Exam type model — a category of exam (e.g. Midterm, Final, Quiz)."""
from __future__ import annotations

from sqlalchemy import Float, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import (
    AuditMixin,
    Base,
    SoftDeleteMixin,
    TenantMixin,
    TimestampMixin,
    UUIDMixin,
)


class ExamType(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "exam_types"
    __table_args__ = (
        UniqueConstraint("institution_id", "code", name="uq_examtype_institution_code"),
    )

    name: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    code: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    # Contribution to a cumulative/term result, if used (percent).
    weightage: Mapped[float | None] = mapped_column(Float, nullable=True)

    def __repr__(self) -> str:  # pragma: no cover
        return f"<ExamType {self.code!r}>"
