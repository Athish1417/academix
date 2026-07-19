"""Concession / scholarship model — a discount applied to a student's fees."""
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


class Concession(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "concessions"
    __table_args__ = (
        UniqueConstraint("institution_id", "code", name="uq_concession_institution_code"),
    )

    name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    code: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    # percentage / fixed
    concession_type: Mapped[str] = mapped_column(
        String(16), nullable=False, default="percentage"
    )
    value: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Concession {self.code!r}>"
