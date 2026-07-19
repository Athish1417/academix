"""Driver model — a transport driver employed by the institution."""
from __future__ import annotations

from sqlalchemy import String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import (
    AuditMixin,
    Base,
    SoftDeleteMixin,
    TenantMixin,
    TimestampMixin,
    UUIDMixin,
)


class Driver(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "drivers"
    __table_args__ = (
        UniqueConstraint(
            "institution_id", "license_number", name="uq_driver_institution_license"
        ),
    )

    name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    license_number: Mapped[str] = mapped_column(String(60), nullable=False, index=True)
    phone: Mapped[str | None] = mapped_column(String(50), nullable=True)
    # active / inactive
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="active")
    address: Mapped[str | None] = mapped_column(String(500), nullable=True)

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Driver {self.name!r}>"
