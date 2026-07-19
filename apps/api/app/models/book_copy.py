"""BookCopy model — a physical copy of a Book, tracked by accession number."""
from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String, UniqueConstraint, Uuid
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
    from app.models.book import Book


class BookCopy(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "book_copies"
    __table_args__ = (
        UniqueConstraint(
            "institution_id",
            "accession_number",
            name="uq_bookcopy_institution_accession_number",
        ),
    )

    book_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("books.id", ondelete="CASCADE"), nullable=False, index=True
    )
    accession_number: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="available")
    shelf: Mapped[str | None] = mapped_column(String(60), nullable=True)

    book: Mapped["Book"] = relationship(
        "Book", foreign_keys=[book_id], lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<BookCopy {self.accession_number!r}>"
