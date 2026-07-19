"""Route model — a transport route with an ordered set of stops."""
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
    from app.models.route_stop import RouteStop
    from app.models.vehicle import Vehicle


class Route(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "routes"
    __table_args__ = (
        UniqueConstraint("institution_id", "code", name="uq_route_institution_code"),
    )

    name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    code: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    fare: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    vehicle_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("vehicles.id", ondelete="SET NULL"), nullable=True, index=True
    )

    vehicle: Mapped["Vehicle | None"] = relationship(
        "Vehicle", foreign_keys=[vehicle_id], lazy="selectin"
    )
    stops: Mapped[list["RouteStop"]] = relationship(
        "RouteStop",
        back_populates="route",
        lazy="selectin",
        cascade="all, delete-orphan",
        order_by="RouteStop.sequence",
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Route {self.code!r}>"
