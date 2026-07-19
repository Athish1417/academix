"""Fee category model — a type of fee (tuition, hostel, transport, exam, other)."""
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


class FeeCategory(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "fee_categories"
    __table_args__ = (
        UniqueConstraint("institution_id", "code", name="uq_feecategory_institution_code"),
    )

    name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    code: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    # tuition / hostel / transport / exam / other
    category_type: Mapped[str] = mapped_column(String(32), nullable=False, default="other")

    def __repr__(self) -> str:  # pragma: no cover
        return f"<FeeCategory {self.code!r}>"
