"""Hostel room model — a room on a hostel floor."""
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
    from app.models.hostel_floor import HostelFloor


class HostelRoom(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "hostel_rooms"

    hostel_floor_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("hostel_floors.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    room_number: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    capacity: Mapped[int | None] = mapped_column(Integer, nullable=True)
    room_type: Mapped[str | None] = mapped_column(String(40), nullable=True)
    # available / full / maintenance
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="available")

    hostel_floor: Mapped["HostelFloor"] = relationship(
        "HostelFloor", foreign_keys=[hostel_floor_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<HostelRoom {self.room_number!r}>"
