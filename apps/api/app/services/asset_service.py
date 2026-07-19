"""Asset business logic: unique tag + category/vendor FK rules + dashboard."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.asset import Asset
from app.repositories.asset_category_repo import AssetCategoryRepository
from app.repositories.asset_repo import AssetRepository
from app.repositories.vendor_repo import VendorRepository
from app.schemas.asset import AssetCreate, AssetUpdate, InventoryDashboard

_SEARCH_FIELDS = ("name", "asset_tag", "location")


class AssetService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.assets = AssetRepository(db)
        self.categories = AssetCategoryRepository(db)
        self.vendors = VendorRepository(db)

    async def list_assets(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        asset_category_id: Optional[uuid.UUID] = None,
        vendor_id: Optional[uuid.UUID] = None,
        status: Optional[str] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Asset], int]:
        rows, total = await self.assets.list_and_count(
            institution_id=institution_id,
            filters={
                "asset_category_id": asset_category_id,
                "vendor_id": vendor_id,
                "status": status,
                "is_active": is_active,
            },
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_asset(self, asset_id: uuid.UUID, *, institution_id: uuid.UUID) -> Asset:
        asset = await self.assets.get(asset_id, institution_id=institution_id)
        if asset is None:
            raise NotFoundException("Asset not found")
        return asset

    async def _validate_category(
        self, asset_category_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if asset_category_id is None:
            return
        if await self.categories.get(
            asset_category_id, institution_id=institution_id
        ) is None:
            raise ValidationException(
                "Unknown asset_category_id",
                details=[
                    {"field": "asset_category_id", "message": "Unknown asset category id"}
                ],
            )

    async def _validate_vendor(
        self, vendor_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if vendor_id is None:
            return
        if await self.vendors.get(vendor_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown vendor_id",
                details=[{"field": "vendor_id", "message": "Unknown vendor id"}],
            )

    async def create_asset(
        self,
        payload: AssetCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Asset:
        if await self.assets.get_by_tag(
            payload.asset_tag, institution_id=institution_id
        ):
            raise ConflictException("An asset with this asset_tag already exists")
        await self._validate_category(
            payload.asset_category_id, institution_id=institution_id
        )
        await self._validate_vendor(payload.vendor_id, institution_id=institution_id)

        asset = Asset(
            name=payload.name,
            asset_tag=payload.asset_tag,
            description=payload.description,
            asset_category_id=payload.asset_category_id,
            vendor_id=payload.vendor_id,
            purchase_date=payload.purchase_date,
            cost=payload.cost,
            quantity=payload.quantity,
            status=payload.status.value,
            location=payload.location,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.assets.add(asset)
        return await self.get_asset(asset.id, institution_id=institution_id)

    async def update_asset(
        self,
        asset_id: uuid.UUID,
        payload: AssetUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Asset:
        asset = await self.get_asset(asset_id, institution_id=institution_id)

        if (
            payload.asset_tag is not None
            and payload.asset_tag.lower() != asset.asset_tag.lower()
        ):
            if await self.assets.get_by_tag(
                payload.asset_tag, institution_id=institution_id
            ):
                raise ConflictException("An asset with this asset_tag already exists")
            asset.asset_tag = payload.asset_tag
        if payload.name is not None:
            asset.name = payload.name
        if payload.description is not None:
            asset.description = payload.description
        if payload.asset_category_id is not None:
            await self._validate_category(
                payload.asset_category_id, institution_id=institution_id
            )
            asset.asset_category_id = payload.asset_category_id
        if payload.vendor_id is not None:
            await self._validate_vendor(
                payload.vendor_id, institution_id=institution_id
            )
            asset.vendor_id = payload.vendor_id
        if payload.purchase_date is not None:
            asset.purchase_date = payload.purchase_date
        if payload.cost is not None:
            asset.cost = payload.cost
        if payload.quantity is not None:
            asset.quantity = payload.quantity
        if payload.status is not None:
            asset.status = payload.status.value
        if payload.location is not None:
            asset.location = payload.location
        if payload.is_active is not None:
            asset.is_active = payload.is_active

        asset.updated_by = actor_id
        await self.db.flush()
        return await self.get_asset(asset.id, institution_id=institution_id)

    async def delete_asset(
        self,
        asset_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        asset = await self.get_asset(asset_id, institution_id=institution_id)
        await self.assets.soft_delete(asset, deleted_by=actor_id)

    async def dashboard(self, *, institution_id: uuid.UUID) -> InventoryDashboard:
        counts = await self.assets.status_counts(institution_id=institution_id)
        total_value = await self.assets.total_value(institution_id=institution_id)
        return InventoryDashboard(
            total_assets=sum(counts.values()),
            available=counts.get("available", 0),
            issued=counts.get("issued", 0),
            damaged=counts.get("damaged", 0),
            maintenance=counts.get("maintenance", 0),
            disposed=counts.get("disposed", 0),
            total_value=total_value,
        )
