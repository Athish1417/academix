"""Exam schedule — a single subject sitting for a section within an exam."""
from __future__ import annotations

import uuid
from datetime import date, time
from typing import TYPE_CHECKING

from sqlalchemy import Date, Float, ForeignKey, Time, Uuid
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
    from app.models.exam import Exam
    from app.models.room import Room
    from app.models.section import Section
    from app.models.subject import Subject


class ExamSchedule(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "exam_schedules"

    exam_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("exams.id", ondelete="CASCADE"), nullable=False, index=True
    )
    section_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("sections.id", ondelete="CASCADE"), nullable=False, index=True
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("subjects.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    room_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("rooms.id", ondelete="SET NULL"), nullable=True, index=True
    )
    exam_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    start_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    end_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    max_marks: Mapped[float] = mapped_column(Float, nullable=False, default=100.0)
    pass_marks: Mapped[float] = mapped_column(Float, nullable=False, default=33.0)

    exam: Mapped["Exam"] = relationship(
        "Exam", foreign_keys=[exam_id], lazy="selectin"
    )
    section: Mapped["Section"] = relationship(
        "Section", foreign_keys=[section_id], lazy="selectin"
    )
    subject: Mapped["Subject"] = relationship(
        "Subject", foreign_keys=[subject_id], lazy="selectin"
    )
    room: Mapped["Room | None"] = relationship(
        "Room", foreign_keys=[room_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<ExamSchedule exam={self.exam_id} subject={self.subject_id}>"
