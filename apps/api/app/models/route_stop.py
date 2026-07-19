"""Route stop model — an ordered pickup/drop point on a transport route."""
from __future__ import annotations

import uuid
from datetime import time
from typing import TYPE_CHECKING

from sqlalchemy import Float, ForeignKey, Integer, String, Time, Uuid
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
    from app.models.route import Route


class RouteStop(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "route_stops"

    route_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("routes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    sequence: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    pickup_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    fare: Mapped[float | None] = mapped_column(Float, nullable=True)

    route: Mapped["Route"] = relationship("Route", back_populates="stops")

    def __repr__(self) -> str:  # pragma: no cover
        return f"<RouteStop {self.name!r} seq={self.sequence}>"
