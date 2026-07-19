"""Book data access."""
from __future__ import annotations

from app.models.book import Book
from app.repositories.base import BaseRepository


class BookRepository(BaseRepository[Book]):
    model = Book
