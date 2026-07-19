"""Route business logic: unique code + optional vehicle FK rule."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.route import Route
from app.repositories.route_repo import RouteRepository
from app.repositories.vehicle_repo import VehicleRepository
from app.schemas.route import RouteCreate, RouteUpdate

_SEARCH_FIELDS = ("name", "code")


class RouteService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.routes = RouteRepository(db)
        self.vehicles = VehicleRepository(db)

    async def list_routes(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        vehicle_id: Optional[uuid.UUID] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Route], int]:
        rows, total = await self.routes.list_and_count(
            institution_id=institution_id,
            filters={"vehicle_id": vehicle_id, "is_active": is_active},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_route(
        self, route_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Route:
        route = await self.routes.get(route_id, institution_id=institution_id)
        if route is None:
            raise NotFoundException("Route not found")
        return route

    async def _validate_vehicle(
        self, vehicle_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if vehicle_id is None:
            return
        if await self.vehicles.get(vehicle_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown vehicle_id",
                details=[{"field": "vehicle_id", "message": "Unknown vehicle id"}],
            )

    async def create_route(
        self,
        payload: RouteCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Route:
        if await self.routes.get_by_code(payload.code, institution_id=institution_id):
            raise ConflictException("A route with this code already exists")
        await self._validate_vehicle(payload.vehicle_id, institution_id=institution_id)

        route = Route(
            name=payload.name,
            code=payload.code,
            description=payload.description,
            fare=payload.fare,
            vehicle_id=payload.vehicle_id,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.routes.add(route)
        return await self.get_route(route.id, institution_id=institution_id)

    async def update_route(
        self,
        route_id: uuid.UUID,
        payload: RouteUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Route:
        route = await self.get_route(route_id, institution_id=institution_id)

        if payload.code is not None and payload.code.lower() != route.code.lower():
            if await self.routes.get_by_code(
                payload.code, institution_id=institution_id
            ):
                raise ConflictException("A route with this code already exists")
            route.code = payload.code
        if payload.name is not None:
            route.name = payload.name
        if payload.description is not None:
            route.description = payload.description
        if payload.fare is not None:
            route.fare = payload.fare
        if payload.vehicle_id is not None:
            await self._validate_vehicle(
                payload.vehicle_id, institution_id=institution_id
            )
            route.vehicle_id = payload.vehicle_id
        if payload.is_active is not None:
            route.is_active = payload.is_active

        route.updated_by = actor_id
        await self.db.flush()
        return await self.get_route(route.id, institution_id=institution_id)

    async def delete_route(
        self,
        route_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        route = await self.get_route(route_id, institution_id=institution_id)
        await self.routes.soft_delete(route, deleted_by=actor_id)
