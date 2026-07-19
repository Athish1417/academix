"""Hostel floor model — a floor level within a hostel building."""
from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Integer, String, Uuid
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
    from app.models.hostel_building import HostelBuilding


class HostelFloor(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "hostel_floors"

    hostel_building_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("hostel_buildings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    floor_number: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    hostel_building: Mapped["HostelBuilding"] = relationship(
        "HostelBuilding", foreign_keys=[hostel_building_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<HostelFloor {self.name!r}>"
