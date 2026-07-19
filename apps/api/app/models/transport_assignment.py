"""Transport assignment — links a student to a route/stop for a period."""
from __future__ import annotations

import uuid
from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Date, Float, ForeignKey, String, Uuid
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
    from app.models.route_stop import RouteStop
    from app.models.student import Student


class TransportAssignment(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "transport_assignments"

    student_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True
    )
    route_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("routes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    route_stop_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("route_stops.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    # active / cancelled
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="active")
    fee_amount: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)

    student: Mapped["Student"] = relationship(
        "Student", foreign_keys=[student_id], lazy="selectin"
    )
    route: Mapped["Route"] = relationship(
        "Route", foreign_keys=[route_id], lazy="selectin"
    )
    route_stop: Mapped["RouteStop | None"] = relationship(
        "RouteStop", foreign_keys=[route_stop_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<TransportAssignment student={self.student_id} route={self.route_id}>"
