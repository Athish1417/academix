"""Academic calendar event — holidays, exams, activities, meetings."""
from __future__ import annotations

import uuid
from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Date, ForeignKey, String, Uuid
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


class CalendarEvent(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "calendar_events"

    title: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    # holiday / exam / event / activity / meeting
    event_type: Mapped[str] = mapped_column(String(32), nullable=False, default="event")
    start_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    is_holiday: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    academic_year_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("academic_years.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    academic_year: Mapped["AcademicYear | None"] = relationship(
        "AcademicYear", foreign_keys=[academic_year_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<CalendarEvent {self.title!r}>"
