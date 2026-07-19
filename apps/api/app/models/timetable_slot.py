"""Timetable slot — a recurring weekly class period for a section."""
from __future__ import annotations

import uuid
from datetime import time
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Integer, String, Time, Uuid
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
    from app.models.room import Room
    from app.models.section import Section
    from app.models.subject import Subject
    from app.models.teacher import Teacher


class TimetableSlot(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "timetable_slots"

    section_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("sections.id", ondelete="CASCADE"), nullable=False, index=True
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("subjects.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    teacher_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("teachers.id", ondelete="SET NULL"), nullable=True, index=True
    )
    room_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("rooms.id", ondelete="SET NULL"), nullable=True, index=True
    )
    academic_year_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("academic_years.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    # 0 = Monday ... 6 = Sunday
    day_of_week: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    start_time: Mapped[time] = mapped_column(Time, nullable=False)
    end_time: Mapped[time] = mapped_column(Time, nullable=False)
    label: Mapped[str | None] = mapped_column(String(80), nullable=True)

    section: Mapped["Section"] = relationship(
        "Section", foreign_keys=[section_id], lazy="selectin"
    )
    subject: Mapped["Subject"] = relationship(
        "Subject", foreign_keys=[subject_id], lazy="selectin"
    )
    teacher: Mapped["Teacher | None"] = relationship(
        "Teacher", foreign_keys=[teacher_id], lazy="selectin"
    )
    room: Mapped["Room | None"] = relationship(
        "Room", foreign_keys=[room_id], lazy="selectin"
    )
    academic_year: Mapped["AcademicYear | None"] = relationship(
        "AcademicYear", foreign_keys=[academic_year_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<TimetableSlot dow={self.day_of_week} {self.start_time}-{self.end_time}>"
