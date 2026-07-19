"""Hostel room data access."""
from __future__ import annotations

from app.models.hostel_room import HostelRoom
from app.repositories.base import BaseRepository


class HostelRoomRepository(BaseRepository[HostelRoom]):
    model = HostelRoom
