"""Driver business logic: unique license number."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException
from app.core.pagination import PageParams
from app.models.driver import Driver
from app.repositories.driver_repo import DriverRepository
from app.schemas.driver import DriverCreate, DriverUpdate

_SEARCH_FIELDS = ("name", "license_number")


class DriverService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.drivers = DriverRepository(db)

    async def list_drivers(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        status: Optional[str] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Driver], int]:
        rows, total = await self.drivers.list_and_count(
            institution_id=institution_id,
            filters={"status": status, "is_active": is_active},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_driver(
        self, driver_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Driver:
        driver = await self.drivers.get(driver_id, institution_id=institution_id)
        if driver is None:
            raise NotFoundException("Driver not found")
        return driver

    async def create_driver(
        self,
        payload: DriverCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Driver:
        if await self.drivers.get_by_license(
            payload.license_number, institution_id=institution_id
        ):
            raise ConflictException("A driver with this license number already exists")

        driver = Driver(
            name=payload.name,
            license_number=payload.license_number,
            phone=payload.phone,
            status=payload.status.value,
            address=payload.address,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.drivers.add(driver)
        return await self.get_driver(driver.id, institution_id=institution_id)

    async def update_driver(
        self,
        driver_id: uuid.UUID,
        payload: DriverUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Driver:
        driver = await self.get_driver(driver_id, institution_id=institution_id)

        if (
            payload.license_number is not None
            and payload.license_number.lower() != driver.license_number.lower()
        ):
            if await self.drivers.get_by_license(
                payload.license_number, institution_id=institution_id
            ):
                raise ConflictException(
                    "A driver with this license number already exists"
                )
            driver.license_number = payload.license_number
        if payload.name is not None:
            driver.name = payload.name
        if payload.phone is not None:
            driver.phone = payload.phone
        if payload.status is not None:
            driver.status = payload.status.value
        if payload.address is not None:
            driver.address = payload.address
        if payload.is_active is not None:
            driver.is_active = payload.is_active

        driver.updated_by = actor_id
        await self.db.flush()
        return await self.get_driver(driver.id, institution_id=institution_id)

    async def delete_driver(
        self,
        driver_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        driver = await self.get_driver(driver_id, institution_id=institution_id)
        await self.drivers.soft_delete(driver, deleted_by=actor_id)
