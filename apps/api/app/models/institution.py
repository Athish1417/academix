"""Institution (tenant) model.

Every user, role, and domain record is scoped to exactly one Institution via
`institution_id` (see `TenantMixin`). This is the top of the ownership tree for
a real school/college onboarding onto Academix.
"""
from __future__ import annotations

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, AuditMixin, SoftDeleteMixin, TimestampMixin, UUIDMixin

# Lifecycle status of an institution account.
INSTITUTION_STATUSES = ("active", "inactive", "suspended")


class Institution(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin):
    __tablename__ = "institutions"

    name: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    slug: Mapped[str | None] = mapped_column(String(120), nullable=True, unique=True)
    code: Mapped[str | None] = mapped_column(String(50), nullable=True)
    # General + official contact channels (real institutions distinguish the two).
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    official_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(50), nullable=True)
    website: Mapped[str | None] = mapped_column(String(255), nullable=True)
    address: Mapped[str | None] = mapped_column(String(500), nullable=True)
    logo: Mapped[str | None] = mapped_column(String(500), nullable=True)
    # active / inactive / suspended
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="active")

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Institution {self.name!r}>"
