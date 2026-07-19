"""Student model — an enrolled student profile, optionally linked to a login User."""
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
from app.models.associations import student_parents

if TYPE_CHECKING:
    from app.models.parent import Parent
    from app.models.program import Program
    from app.models.section import Section


class Student(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "students"
    __table_args__ = (
        UniqueConstraint(
            "institution_id", "admission_number", name="uq_student_institution_admno"
        ),
    )

    user_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    admission_number: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    roll_number: Mapped[str | None] = mapped_column(String(40), nullable=True)
    first_name: Mapped[str] = mapped_column(String(120), nullable=False)
    last_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    phone: Mapped[str | None] = mapped_column(String(50), nullable=True)
    gender: Mapped[str | None] = mapped_column(String(32), nullable=True)
    date_of_birth: Mapped[date | None] = mapped_column(Date, nullable=True)
    blood_group: Mapped[str | None] = mapped_column(String(8), nullable=True)
    address: Mapped[str | None] = mapped_column(String(500), nullable=True)
    admission_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    # enrolled / graduated / withdrawn / suspended
    enrollment_status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="enrolled"
    )
    program_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("programs.id", ondelete="SET NULL"), nullable=True, index=True
    )
    section_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("sections.id", ondelete="SET NULL"), nullable=True, index=True
    )

    program: Mapped["Program | None"] = relationship(
        "Program", foreign_keys=[program_id], lazy="selectin"
    )
    section: Mapped["Section | None"] = relationship(
        "Section", foreign_keys=[section_id], lazy="selectin"
    )
    # Read-only view of linked parents; links are written via the service.
    parents: Mapped[list["Parent"]] = relationship(
        "Parent",
        secondary=student_parents,
        lazy="selectin",
        viewonly=True,
    )

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}".strip()

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Student {self.admission_number!r}>"
