"""Asset model — a physical inventory item tracked by the institution."""
from __future__ import annotations

import uuid
from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Date, Float, ForeignKey, Integer, String, UniqueConstraint, Uuid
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
    from app.models.asset_category import AssetCategory
    from app.models.vendor import Vendor


class Asset(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "assets"
    __table_args__ = (
        UniqueConstraint(
            "institution_id", "asset_tag", name="uq_asset_institution_asset_tag"
        ),
    )

    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    asset_tag: Mapped[str] = mapped_column(String(60), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    asset_category_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("asset_categories.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    vendor_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("vendors.id", ondelete="SET NULL"), nullable=True, index=True
    )
    purchase_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    cost: Mapped[float | None] = mapped_column(Float, nullable=True)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="available")
    location: Mapped[str | None] = mapped_column(String(160), nullable=True)

    asset_category: Mapped["AssetCategory | None"] = relationship(
        "AssetCategory", foreign_keys=[asset_category_id], lazy="selectin"
    )
    vendor: Mapped["Vendor | None"] = relationship(
        "Vendor", foreign_keys=[vendor_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Asset {self.asset_tag!r}>"
