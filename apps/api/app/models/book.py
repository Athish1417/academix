"""Book model — a catalogued library title (with category, publisher, authors)."""
from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import (
    AuditMixin,
    Base,
    SoftDeleteMixin,
    TenantMixin,
    TimestampMixin,
    UUIDMixin,
)
from app.models.associations import book_authors

if TYPE_CHECKING:
    from app.models.author import Author
    from app.models.book_category import BookCategory
    from app.models.publisher import Publisher


class Book(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "books"

    title: Mapped[str] = mapped_column(String(300), nullable=False, index=True)
    isbn: Mapped[str | None] = mapped_column(String(32), nullable=True, index=True)
    edition: Mapped[str | None] = mapped_column(String(40), nullable=True)
    description: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    book_category_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("book_categories.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    publisher_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("publishers.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    book_category: Mapped["BookCategory | None"] = relationship(
        "BookCategory", foreign_keys=[book_category_id], lazy="selectin"
    )
    publisher: Mapped["Publisher | None"] = relationship(
        "Publisher", foreign_keys=[publisher_id], lazy="selectin"
    )
    authors: Mapped[list["Author"]] = relationship(
        "Author", secondary=book_authors, lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Book {self.title!r}>"
