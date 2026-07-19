"""Fee structure model + line items — a reusable fee plan."""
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
    from app.models.academic_year import AcademicYear
    from app.models.fee_category import FeeCategory
    from app.models.program import Program


class FeeStructure(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "fee_structures"
    __table_args__ = (
        UniqueConstraint("institution_id", "code", name="uq_feestructure_institution_code"),
    )

    name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    code: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    program_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("programs.id", ondelete="SET NULL"), nullable=True, index=True
    )
    academic_year_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True, index=True
    )
    fine_per_day: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)

    program: Mapped["Program | None"] = relationship(
        "Program", foreign_keys=[program_id], lazy="selectin"
    )
    academic_year: Mapped["AcademicYear | None"] = relationship(
        "AcademicYear", foreign_keys=[academic_year_id], lazy="selectin"
    )
    items: Mapped[list["FeeStructureItem"]] = relationship(
        "FeeStructureItem",
        back_populates="fee_structure",
        lazy="selectin",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<FeeStructure {self.code!r}>"


class FeeStructureItem(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "fee_structure_items"

    fee_structure_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("fee_structures.id", ondelete="CASCADE"), nullable=False, index=True
    )
    fee_category_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("fee_categories.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    label: Mapped[str | None] = mapped_column(String(160), nullable=True)
    amount: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)

    fee_structure: Mapped["FeeStructure"] = relationship(
        "FeeStructure", back_populates="items"
    )
    fee_category: Mapped["FeeCategory"] = relationship(
        "FeeCategory", foreign_keys=[fee_category_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<FeeStructureItem {self.amount}>"
