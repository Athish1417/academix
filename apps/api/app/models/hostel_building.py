"""Hostel building model — a residential building/block within an institution."""
from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import Float, ForeignKey, String, UniqueConstraint, Uuid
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
    from app.models.teacher import Teacher


class HostelBuilding(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "hostel_buildings"
    __table_args__ = (
        UniqueConstraint(
            "institution_id", "code", name="uq_hostelbuilding_institution_code"
        ),
    )

    name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    code: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    # boys / girls / co_ed
    gender: Mapped[str] = mapped_column(String(16), nullable=False, default="co_ed")
    warden_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("teachers.id", ondelete="SET NULL"), nullable=True, index=True
    )
    monthly_fee: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)

    warden: Mapped["Teacher | None"] = relationship(
        "Teacher", foreign_keys=[warden_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<HostelBuilding {self.code!r}>"
