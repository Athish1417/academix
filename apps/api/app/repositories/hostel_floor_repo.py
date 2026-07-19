"""Hostel floor data access."""
from __future__ import annotations

from app.models.hostel_floor import HostelFloor
from app.repositories.base import BaseRepository


class HostelFloorRepository(BaseRepository[HostelFloor]):
    model = HostelFloor
