"""Route stop data access."""
from __future__ import annotations

from app.models.route_stop import RouteStop
from app.repositories.base import BaseRepository


class RouteStopRepository(BaseRepository[RouteStop]):
    model = RouteStop
