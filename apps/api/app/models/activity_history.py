"""ActivityHistory model — human-readable activity feed rows."""
from __future__ import annotations

import uuid

from sqlalchemy import String, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, TenantMixin, TimestampMixin, UUIDMixin


class ActivityHistory(Base, UUIDMixin, TimestampMixin, TenantMixin):
    __tablename__ = "activity_history"

    user_id: Mapped[uuid.UUID | None] = mapped_column(Uuid, nullable=True, index=True)
    action: Mapped[str] = mapped_column(String(60), nullable=False)
    description: Mapped[str] = mapped_column(String(500), nullable=False)
    resource: Mapped[str | None] = mapped_column(String(80), nullable=True)
    resource_id: Mapped[str | None] = mapped_column(String(80), nullable=True)

    def __repr__(self) -> str:  # pragma: no cover
        return f"<ActivityHistory {self.action} {self.resource}>"
