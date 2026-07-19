"""AssetMaintenance business logic: schedule/track service events."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.asset_maintenance import AssetMaintenance
from app.repositories.asset_maintenance_repo import AssetMaintenanceRepository
from app.repositories.asset_repo import AssetRepository
from app.schemas.asset_maintenance import (
    AssetMaintenanceCreate,
    AssetMaintenanceUpdate,
)

_ACTIVE_STATUSES = ("scheduled", "in_progress")


class AssetMaintenanceService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.maintenance = AssetMaintenanceRepository(db)
        self.assets = AssetRepository(db)

    async def list_maintenance(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        asset_id: Optional[uuid.UUID] = None,
        status: Optional[str] = None,
    ) -> tuple[list[AssetMaintenance], int]:
        rows, total = await self.maintenance.list_and_count(
            institution_id=institution_id,
            filters={"asset_id": asset_id, "status": status},
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_maintenance(
        self, maintenance_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> AssetMaintenance:
        record = await self.maintenance.get(
            maintenance_id, institution_id=institution_id
        )
        if record is None:
            raise NotFoundException("Asset maintenance record not found")
        return record

    async def _require_asset(self, asset_id: uuid.UUID, *, institution_id: uuid.UUID):
        asset = await self.assets.get(asset_id, institution_id=institution_id)
        if asset is None:
            raise ValidationException(
                "Unknown asset_id",
                details=[{"field": "asset_id", "message": "Unknown asset id"}],
            )
        return asset

    async def create(
        self,
        payload: AssetMaintenanceCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> AssetMaintenance:
        asset = await self._require_asset(
            payload.asset_id, institution_id=institution_id
        )
        record = AssetMaintenance(
            asset_id=payload.asset_id,
            maintenance_date=payload.maintenance_date,
            description=payload.description,
            cost=payload.cost,
            status=payload.status.value,
            performed_by=payload.performed_by,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.maintenance.add(record)
        if payload.status.value in _ACTIVE_STATUSES:
            asset.status = "maintenance"
            asset.updated_by = actor_id
        await self.db.flush()
        return await self.get_maintenance(record.id, institution_id=institution_id)

    async def update(
        self,
        maintenance_id: uuid.UUID,
        payload: AssetMaintenanceUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> AssetMaintenance:
        record = await self.get_maintenance(
            maintenance_id, institution_id=institution_id
        )
        if payload.maintenance_date is not None:
            record.maintenance_date = payload.maintenance_date
        if payload.description is not None:
            record.description = payload.description
        if payload.cost is not None:
            record.cost = payload.cost
        if payload.status is not None:
            record.status = payload.status.value
        if payload.performed_by is not None:
            record.performed_by = payload.performed_by

        record.updated_by = actor_id
        await self.db.flush()
        return await self.get_maintenance(record.id, institution_id=institution_id)

    async def complete(
        self,
        maintenance_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> AssetMaintenance:
        record = await self.get_maintenance(
            maintenance_id, institution_id=institution_id
        )
        record.status = "completed"
        record.updated_by = actor_id

        asset = await self.assets.get(record.asset_id, institution_id=institution_id)
        if asset is not None:
            asset.status = "available"
            asset.updated_by = actor_id

        await self.db.flush()
        return await self.get_maintenance(record.id, institution_id=institution_id)

    async def delete(
        self,
        maintenance_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        record = await self.get_maintenance(
            maintenance_id, institution_id=institution_id
        )
        await self.maintenance.soft_delete(record, deleted_by=actor_id)
