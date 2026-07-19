"""Term data access."""
from __future__ import annotations

from app.models.term import Term
from app.repositories.base import BaseRepository


class TermRepository(BaseRepository[Term]):
    model = Term
