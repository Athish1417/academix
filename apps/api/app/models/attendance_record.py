"""Attendance record — one student's status for a date (daily or subject-wise)."""
from __future__ import annotations

import uuid
from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Date, ForeignKey, String, UniqueConstraint, Uuid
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
    from app.models.section import Section
    from app.models.student import Student
    from app.models.subject import Subject
    from app.models.teacher import Teacher


class AttendanceRecord(
    Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin
):
    __tablename__ = "attendance_records"
    __table_args__ = (
        # One record per student per date per subject (subject NULL = daily).
        UniqueConstraint(
            "student_id", "attendance_date", "subject_id",
            name="uq_attendance_student_date_subject",
        ),
    )

    student_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True
    )
    section_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("sections.id", ondelete="SET NULL"), nullable=True, index=True
    )
    # NULL subject = daily attendance; set = subject-wise attendance.
    subject_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("subjects.id", ondelete="SET NULL"), nullable=True, index=True
    )
    # The teacher who recorded it (teacher-wise reporting).
    marked_by_teacher_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("teachers.id", ondelete="SET NULL"), nullable=True, index=True
    )
    attendance_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    # present / absent / late / excused / half_day
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="present")
    remarks: Mapped[str | None] = mapped_column(String(255), nullable=True)

    student: Mapped["Student"] = relationship(
        "Student", foreign_keys=[student_id], lazy="selectin"
    )
    section: Mapped["Section | None"] = relationship(
        "Section", foreign_keys=[section_id], lazy="selectin"
    )
    subject: Mapped["Subject | None"] = relationship(
        "Subject", foreign_keys=[subject_id], lazy="selectin"
    )
    marked_by_teacher: Mapped["Teacher | None"] = relationship(
        "Teacher", foreign_keys=[marked_by_teacher_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<AttendanceRecord {self.attendance_date} {self.status}>"
