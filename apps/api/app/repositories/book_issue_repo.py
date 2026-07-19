"""BookIssue data access (incl. dashboard count helpers)."""
from __future__ import annotations

import uuid
from datetime import date

from sqlalchemy import func, select

from app.models.book_issue import BookIssue
from app.repositories.base import BaseRepository


class BookIssueRepository(BaseRepository[BookIssue]):
    model = BookIssue

    async def count_issued(self, *, institution_id: uuid.UUID) -> int:
        stmt = select(func.count()).select_from(BookIssue).where(
            BookIssue.status == "issued",
            BookIssue.institution_id == institution_id,
            BookIssue.deleted_at.is_(None),
        )
        return int((await self.db.execute(stmt)).scalar_one())

    async def count_overdue(self, today: date, *, institution_id: uuid.UUID) -> int:
        stmt = select(func.count()).select_from(BookIssue).where(
            BookIssue.status == "issued",
            BookIssue.due_date.is_not(None),
            BookIssue.due_date < today,
            BookIssue.institution_id == institution_id,
            BookIssue.deleted_at.is_(None),
        )
        return int((await self.db.execute(stmt)).scalar_one())
