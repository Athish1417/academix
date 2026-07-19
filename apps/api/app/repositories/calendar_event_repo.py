"""Calendar event data access."""
from __future__ import annotations

from app.models.calendar_event import CalendarEvent
from app.repositories.base import BaseRepository


class CalendarEventRepository(BaseRepository[CalendarEvent]):
    model = CalendarEvent
