"""Author data access."""
from __future__ import annotations

import uuid
from typing import Sequence

from sqlalchemy import select

from app.models.author import Author
from app.repositories.base import BaseRepository


class AuthorRepository(BaseRepository[Author]):
    model = Author

    async def get_many(
        self, author_ids: Sequence[uuid.UUID], *, institution_id: uuid.UUID
    ) -> list[Author]:
        if not author_ids:
            return []
        stmt = select(Author).where(
            Author.id.in_(author_ids),
            Author.institution_id == institution_id,
            Author.deleted_at.is_(None),
        )
        return list((await self.db.execute(stmt)).scalars().unique().all())
