"""AssetMaintenance model — a service or repair event for an asset."""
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
    from app.models.asset import Asset


class AssetMaintenance(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "asset_maintenance"

    asset_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, index=True
    )
    maintenance_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    cost: Mapped[float | None] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="scheduled")
    performed_by: Mapped[str | None] = mapped_column(String(200), nullable=True)

    asset: Mapped["Asset"] = relationship(
        "Asset", foreign_keys=[asset_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<AssetMaintenance {self.id!r}>"
