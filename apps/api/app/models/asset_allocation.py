"""AssetAllocation model — an issuance of an asset to a holder."""
from __future__ import annotations

import uuid
from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Date, ForeignKey, String, Uuid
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


class AssetAllocation(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "asset_allocations"

    asset_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, index=True
    )
    allocated_to_type: Mapped[str | None] = mapped_column(String(32), nullable=True)
    allocated_to_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    allocated_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    returned_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="issued")

    asset: Mapped["Asset"] = relationship(
        "Asset", foreign_keys=[asset_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<AssetAllocation {self.id!r}>"
