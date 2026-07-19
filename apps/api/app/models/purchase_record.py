"""PurchaseRecord model — a procurement transaction for an asset."""
from __future__ import annotations

import uuid
from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Date, Float, ForeignKey, Integer, String, Uuid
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
    from app.models.vendor import Vendor


class PurchaseRecord(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "purchase_records"

    vendor_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("vendors.id", ondelete="SET NULL"), nullable=True, index=True
    )
    asset_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("assets.id", ondelete="SET NULL"), nullable=True, index=True
    )
    purchase_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    amount: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    invoice_number: Mapped[str | None] = mapped_column(String(80), nullable=True)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    vendor: Mapped["Vendor | None"] = relationship(
        "Vendor", foreign_keys=[vendor_id], lazy="selectin"
    )
    asset: Mapped["Asset | None"] = relationship(
        "Asset", foreign_keys=[asset_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<PurchaseRecord {self.invoice_number!r}>"
