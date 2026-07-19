"""BookIssue model — a lending record of a BookCopy to a Student."""
from __future__ import annotations

import uuid
from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Date, Float, ForeignKey, String, Uuid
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
    from app.models.book_copy import BookCopy
    from app.models.student import Student


class BookIssue(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "book_issues"

    book_copy_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("book_copies.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("students.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    issue_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    due_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    return_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="issued")
    fine_amount: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    fine_per_day: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)

    book_copy: Mapped["BookCopy"] = relationship(
        "BookCopy", foreign_keys=[book_copy_id], lazy="selectin"
    )
    student: Mapped["Student"] = relationship(
        "Student", foreign_keys=[student_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<BookIssue {self.id} status={self.status!r}>"
