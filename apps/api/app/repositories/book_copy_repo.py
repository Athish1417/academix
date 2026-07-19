"""BookCopy data access."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import func, select

from app.models.book_copy import BookCopy
from app.repositories.base import BaseRepository


class BookCopyRepository(BaseRepository[BookCopy]):
    model = BookCopy

    async def get_by_accession(
        self, accession_number: str, *, institution_id: uuid.UUID
    ) -> Optional[BookCopy]:
        stmt = select(BookCopy).where(
            func.lower(BookCopy.accession_number) == accession_number.lower(),
            BookCopy.institution_id == institution_id,
            BookCopy.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()

    async def find_available(
        self, book_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Optional[BookCopy]:
        """Return the first available copy of a book, if any."""
        stmt = select(BookCopy).where(
            BookCopy.book_id == book_id,
            BookCopy.status == "available",
            BookCopy.institution_id == institution_id,
            BookCopy.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()
