"""Publisher data access."""
from __future__ import annotations

from app.models.publisher import Publisher
from app.repositories.base import BaseRepository


class PublisherRepository(BaseRepository[Publisher]):
    model = Publisher
