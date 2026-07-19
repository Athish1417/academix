"""Vehicle business logic: unique registration + optional driver FK rule."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.vehicle import Vehicle
from app.repositories.driver_repo import DriverRepository
from app.repositories.vehicle_repo import VehicleRepository
from app.schemas.vehicle import VehicleCreate, VehicleUpdate

_SEARCH_FIELDS = ("registration_number", "model")


class VehicleService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.vehicles = VehicleRepository(db)
        self.drivers = DriverRepository(db)

    async def list_vehicles(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        status: Optional[str] = None,
        driver_id: Optional[uuid.UUID] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Vehicle], int]:
        rows, total = await self.vehicles.list_and_count(
            institution_id=institution_id,
            filters={
                "status": status,
                "driver_id": driver_id,
                "is_active": is_active,
            },
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_vehicle(
        self, vehicle_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Vehicle:
        vehicle = await self.vehicles.get(vehicle_id, institution_id=institution_id)
        if vehicle is None:
            raise NotFoundException("Vehicle not found")
        return vehicle

    async def _validate_driver(
        self, driver_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if driver_id is None:
            return
        if await self.drivers.get(driver_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown driver_id",
                details=[{"field": "driver_id", "message": "Unknown driver id"}],
            )

    async def create_vehicle(
        self,
        payload: VehicleCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Vehicle:
        if await self.vehicles.get_by_registration(
            payload.registration_number, institution_id=institution_id
        ):
            raise ConflictException(
                "A vehicle with this registration number already exists"
            )
        await self._validate_driver(payload.driver_id, institution_id=institution_id)

        vehicle = Vehicle(
            registration_number=payload.registration_number,
            model=payload.model,
            capacity=payload.capacity,
            vehicle_type=payload.vehicle_type,
            status=payload.status.value,
            driver_id=payload.driver_id,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.vehicles.add(vehicle)
        return await self.get_vehicle(vehicle.id, institution_id=institution_id)

    async def update_vehicle(
        self,
        vehicle_id: uuid.UUID,
        payload: VehicleUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Vehicle:
        vehicle = await self.get_vehicle(vehicle_id, institution_id=institution_id)

        if (
            payload.registration_number is not None
            and payload.registration_number.lower()
            != vehicle.registration_number.lower()
        ):
            if await self.vehicles.get_by_registration(
                payload.registration_number, institution_id=institution_id
            ):
                raise ConflictException(
                    "A vehicle with this registration number already exists"
                )
            vehicle.registration_number = payload.registration_number
        if payload.model is not None:
            vehicle.model = payload.model
        if payload.capacity is not None:
            vehicle.capacity = payload.capacity
        if payload.vehicle_type is not None:
            vehicle.vehicle_type = payload.vehicle_type
        if payload.status is not None:
            vehicle.status = payload.status.value
        if payload.driver_id is not None:
            await self._validate_driver(payload.driver_id, institution_id=institution_id)
            vehicle.driver_id = payload.driver_id
        if payload.is_active is not None:
            vehicle.is_active = payload.is_active

        vehicle.updated_by = actor_id
        await self.db.flush()
        return await self.get_vehicle(vehicle.id, institution_id=institution_id)

    async def delete_vehicle(
        self,
        vehicle_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        vehicle = await self.get_vehicle(vehicle_id, institution_id=institution_id)
        await self.vehicles.soft_delete(vehicle, deleted_by=actor_id)
