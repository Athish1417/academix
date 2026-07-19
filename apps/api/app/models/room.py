"""Room model — a physical space used for classes and exams."""
from __future__ import annotations

from sqlalchemy import Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import (
    AuditMixin,
    Base,
    SoftDeleteMixin,
    TenantMixin,
    TimestampMixin,
    UUIDMixin,
)


class Room(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "rooms"
    __table_args__ = (
        UniqueConstraint("institution_id", "code", name="uq_room_institution_code"),
    )

    name: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    code: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    building: Mapped[str | None] = mapped_column(String(120), nullable=True)
    capacity: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # classroom / lab / hall / office
    room_type: Mapped[str] = mapped_column(String(32), nullable=False, default="classroom")

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Room {self.code!r}>"
