"""Term/semester model within an academic year."""
from __future__ import annotations

import uuid
from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Date, ForeignKey, Integer, String, Uuid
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


class Term(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "terms"

    name: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    academic_year_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("academic_years.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    term_order: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    academic_year: Mapped["AcademicYear"] = relationship(
        "AcademicYear", foreign_keys=[academic_year_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Term {self.name!r}>"
