"""Course model — a Subject offered within a Program, taught by teacher(s)."""
from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Integer, String, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import (
    AuditMixin,
    Base,
    SoftDeleteMixin,
    TenantMixin,
    TimestampMixin,
    UUIDMixin,
)
from app.models.associations import course_teachers

if TYPE_CHECKING:
    from app.models.program import Program
    from app.models.subject import Subject
    from app.models.teacher import Teacher


class Course(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "courses"
    __table_args__ = (
        UniqueConstraint("institution_id", "code", name="uq_course_institution_code"),
    )

    name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    code: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    credits: Mapped[int | None] = mapped_column(Integer, nullable=True)
    program_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("programs.id", ondelete="CASCADE"), nullable=False, index=True
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("subjects.id", ondelete="RESTRICT"), nullable=False, index=True
    )

    program: Mapped["Program"] = relationship(
        "Program", foreign_keys=[program_id], lazy="selectin"
    )
    subject: Mapped["Subject"] = relationship(
        "Subject", foreign_keys=[subject_id], lazy="selectin"
    )
    teachers: Mapped[list["Teacher"]] = relationship(
        "Teacher", secondary=course_teachers, lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Course {self.code!r}>"
