"""Permission model — a GLOBAL, shared catalog (not tenant-scoped).

Codes follow the `resource:action` convention (e.g. "user:read").
Roles (tenant-scoped) reference these permissions via role_permissions.
"""
from __future__ import annotations

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, TimestampMixin, UUIDMixin


class Permission(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "permissions"

    code: Mapped[str] = mapped_column(String(100), nullable=False, unique=True, index=True)
    resource: Mapped[str] = mapped_column(String(60), nullable=False, index=True)
    action: Mapped[str] = mapped_column(String(60), nullable=False)
    label: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str | None] = mapped_column(String(400), nullable=True)

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Permission {self.code!r}>"
