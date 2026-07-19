"""Hostel bed model — an individual bed within a hostel room."""
from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String, Uuid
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
    from app.models.hostel_room import HostelRoom


class HostelBed(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "hostel_beds"

    hostel_room_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("hostel_rooms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    bed_number: Mapped[str] = mapped_column(String(40), nullable=False)
    # available / occupied
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="available")

    hostel_room: Mapped["HostelRoom"] = relationship(
        "HostelRoom", foreign_keys=[hostel_room_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<HostelBed {self.bed_number!r}>"
