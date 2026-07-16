"""Program model — a course of study (e.g. Grade 10, BSc Computer Science)."""
from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Integer, String, UniqueConstraint, Uuid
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
    from app.models.department import Department


class Program(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "programs"
    __table_args__ = (
        UniqueConstraint("institution_id", "code", name="uq_program_institution_code"),
    )

    name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    code: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    # primary / secondary / senior_secondary / undergraduate / postgraduate
    level: Mapped[str] = mapped_column(String(32), nullable=False, default="secondary")
    duration_years: Mapped[int | None] = mapped_column(Integer, nullable=True)
    department_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True, index=True
    )

    department: Mapped["Department | None"] = relationship(
        "Department", foreign_keys=[department_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Program {self.code!r}>"
