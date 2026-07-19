"""Mark model — a student's result for one exam schedule (subject sitting)."""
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
    from app.models.exam_schedule import ExamSchedule
    from app.models.student import Student


class Mark(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "marks"
    __table_args__ = (
        UniqueConstraint(
            "exam_schedule_id", "student_id", name="uq_mark_schedule_student"
        ),
    )

    exam_schedule_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("exam_schedules.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True
    )
    marks_obtained: Mapped[float | None] = mapped_column(Float, nullable=True)
    is_absent: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    grade: Mapped[str | None] = mapped_column(String(8), nullable=True)
    grade_point: Mapped[float | None] = mapped_column(Float, nullable=True)
    remarks: Mapped[str | None] = mapped_column(String(255), nullable=True)

    exam_schedule: Mapped["ExamSchedule"] = relationship(
        "ExamSchedule", foreign_keys=[exam_schedule_id], lazy="selectin"
    )
    student: Mapped["Student"] = relationship(
        "Student", foreign_keys=[student_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Mark student={self.student_id} marks={self.marks_obtained}>"
