"""Vehicle model — a transport vehicle (bus/van) owned by the institution."""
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
    from app.models.driver import Driver


class Vehicle(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "vehicles"
    __table_args__ = (
        UniqueConstraint(
            "institution_id",
            "registration_number",
            name="uq_vehicle_institution_registration",
        ),
    )

    registration_number: Mapped[str] = mapped_column(
        String(40), nullable=False, index=True
    )
    model: Mapped[str | None] = mapped_column(String(120), nullable=True)
    capacity: Mapped[int | None] = mapped_column(Integer, nullable=True)
    vehicle_type: Mapped[str | None] = mapped_column(String(40), nullable=True)
    # active / maintenance / inactive
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="active")
    driver_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("drivers.id", ondelete="SET NULL"), nullable=True, index=True
    )

    driver: Mapped["Driver | None"] = relationship(
        "Driver", foreign_keys=[driver_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Vehicle {self.registration_number!r}>"
