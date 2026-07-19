"""Route stop business logic: parent route FK rule."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.route_stop import RouteStop
from app.repositories.route_repo import RouteRepository
from app.repositories.route_stop_repo import RouteStopRepository
from app.schemas.route_stop import RouteStopCreate, RouteStopUpdate

_SEARCH_FIELDS = ("name",)


class RouteStopService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.stops = RouteStopRepository(db)
        self.routes = RouteRepository(db)

    async def list_stops(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        route_id: Optional[uuid.UUID] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[RouteStop], int]:
        rows, total = await self.stops.list_and_count(
            institution_id=institution_id,
            filters={"route_id": route_id, "is_active": is_active},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_stop(
        self, stop_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> RouteStop:
        stop = await self.stops.get(stop_id, institution_id=institution_id)
        if stop is None:
            raise NotFoundException("Route stop not found")
        return stop

    async def _require_route(
        self, route_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        if await self.routes.get(route_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown route_id",
                details=[{"field": "route_id", "message": "Unknown route id"}],
            )

    async def create_stop(
        self,
        payload: RouteStopCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> RouteStop:
        await self._require_route(payload.route_id, institution_id=institution_id)

        stop = RouteStop(
            route_id=payload.route_id,
            name=payload.name,
            sequence=payload.sequence,
            pickup_time=payload.pickup_time,
            fare=payload.fare,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.stops.add(stop)
        return await self.get_stop(stop.id, institution_id=institution_id)

    async def update_stop(
        self,
        stop_id: uuid.UUID,
        payload: RouteStopUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> RouteStop:
        stop = await self.get_stop(stop_id, institution_id=institution_id)

        if payload.name is not None:
            stop.name = payload.name
        if payload.sequence is not None:
            stop.sequence = payload.sequence
        if payload.pickup_time is not None:
            stop.pickup_time = payload.pickup_time
        if payload.fare is not None:
            stop.fare = payload.fare
        if payload.is_active is not None:
            stop.is_active = payload.is_active

        stop.updated_by = actor_id
        await self.db.flush()
        return await self.get_stop(stop.id, institution_id=institution_id)

    async def delete_stop(
        self,
        stop_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        stop = await self.get_stop(stop_id, institution_id=institution_id)
        await self.stops.soft_delete(stop, deleted_by=actor_id)
