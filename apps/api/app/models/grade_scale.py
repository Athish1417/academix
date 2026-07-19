"""Grade scale + grade bands — maps a percentage to a letter grade / point."""
from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Float, ForeignKey, String, UniqueConstraint, Uuid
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
    from app.models.grade_scale import GradeBand  # noqa: F401


class GradeScale(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "grade_scales"
    __table_args__ = (
        UniqueConstraint("institution_id", "code", name="uq_gradescale_institution_code"),
    )

    name: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    code: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    is_default: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    bands: Mapped[list["GradeBand"]] = relationship(
        "GradeBand",
        back_populates="grade_scale",
        lazy="selectin",
        cascade="all, delete-orphan",
        order_by="GradeBand.min_percent.desc()",
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<GradeScale {self.code!r}>"


class GradeBand(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "grade_bands"

    grade_scale_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("grade_scales.id", ondelete="CASCADE"), nullable=False, index=True
    )
    grade: Mapped[str] = mapped_column(String(8), nullable=False)
    min_percent: Mapped[float] = mapped_column(Float, nullable=False)
    max_percent: Mapped[float] = mapped_column(Float, nullable=False)
    grade_point: Mapped[float | None] = mapped_column(Float, nullable=True)
    description: Mapped[str | None] = mapped_column(String(120), nullable=True)

    grade_scale: Mapped["GradeScale"] = relationship(
        "GradeScale", back_populates="bands"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<GradeBand {self.grade!r} {self.min_percent}-{self.max_percent}>"
