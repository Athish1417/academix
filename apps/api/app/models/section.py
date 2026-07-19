"""Section model — a class group (e.g. Grade 10-A) within a program/year."""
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

if TYPE_CHECKING:
    from app.models.academic_year import AcademicYear
    from app.models.program import Program
    from app.models.room import Room
    from app.models.teacher import Teacher


class Section(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "sections"
    __table_args__ = (
        UniqueConstraint("institution_id", "code", name="uq_section_institution_code"),
    )

    name: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    code: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    capacity: Mapped[int | None] = mapped_column(Integer, nullable=True)
    program_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("programs.id", ondelete="CASCADE"), nullable=False, index=True
    )
    academic_year_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("academic_years.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    class_teacher_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("teachers.id", ondelete="SET NULL"), nullable=True, index=True
    )
    room_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("rooms.id", ondelete="SET NULL"), nullable=True, index=True
    )

    program: Mapped["Program"] = relationship(
        "Program", foreign_keys=[program_id], lazy="selectin"
    )
    academic_year: Mapped["AcademicYear | None"] = relationship(
        "AcademicYear", foreign_keys=[academic_year_id], lazy="selectin"
    )
    class_teacher: Mapped["Teacher | None"] = relationship(
        "Teacher", foreign_keys=[class_teacher_id], lazy="selectin"
    )
    room: Mapped["Room | None"] = relationship(
        "Room", foreign_keys=[room_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Section {self.code!r}>"
