"""AssetAllocation business logic: issue an asset and return it."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.asset_allocation import AssetAllocation
from app.repositories.asset_allocation_repo import AssetAllocationRepository
from app.repositories.asset_repo import AssetRepository
from app.schemas.asset_allocation import AssetAllocationCreate, AssetReturnIn


class AssetAllocationService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.allocations = AssetAllocationRepository(db)
        self.assets = AssetRepository(db)

    async def list_allocations(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        asset_id: Optional[uuid.UUID] = None,
        status: Optional[str] = None,
    ) -> tuple[list[AssetAllocation], int]:
        rows, total = await self.allocations.list_and_count(
            institution_id=institution_id,
            filters={"asset_id": asset_id, "status": status},
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_allocation(
        self, allocation_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> AssetAllocation:
        allocation = await self.allocations.get(
            allocation_id, institution_id=institution_id
        )
        if allocation is None:
            raise NotFoundException("Asset allocation not found")
        return allocation

    async def _require_asset(self, asset_id: uuid.UUID, *, institution_id: uuid.UUID):
        asset = await self.assets.get(asset_id, institution_id=institution_id)
        if asset is None:
            raise ValidationException(
                "Unknown asset_id",
                details=[{"field": "asset_id", "message": "Unknown asset id"}],
            )
        return asset

    async def allocate(
        self,
        payload: AssetAllocationCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> AssetAllocation:
        asset = await self._require_asset(
            payload.asset_id, institution_id=institution_id
        )
        allocation = AssetAllocation(
            asset_id=payload.asset_id,
            allocated_to_type=payload.allocated_to_type,
            allocated_to_name=payload.allocated_to_name,
            allocated_date=payload.allocated_date,
            status="issued",
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.allocations.add(allocation)
        asset.status = "issued"
        asset.updated_by = actor_id
        await self.db.flush()
        return await self.get_allocation(allocation.id, institution_id=institution_id)

    async def return_asset(
        self,
        allocation_id: uuid.UUID,
        payload: AssetReturnIn,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> AssetAllocation:
        allocation = await self.get_allocation(
            allocation_id, institution_id=institution_id
        )
        allocation.status = "returned"
        allocation.returned_date = payload.returned_date
        allocation.updated_by = actor_id

        asset = await self.assets.get(
            allocation.asset_id, institution_id=institution_id
        )
        if asset is not None:
            asset.status = "available"
            asset.updated_by = actor_id

        await self.db.flush()
        return await self.get_allocation(allocation.id, institution_id=institution_id)
