"""PurchaseRecord business logic: vendor/asset FK rules + CRUD."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.purchase_record import PurchaseRecord
from app.repositories.asset_repo import AssetRepository
from app.repositories.purchase_record_repo import PurchaseRecordRepository
from app.repositories.vendor_repo import VendorRepository
from app.schemas.purchase_record import PurchaseRecordCreate, PurchaseRecordUpdate

_SEARCH_FIELDS = ("invoice_number",)


class PurchaseRecordService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.records = PurchaseRecordRepository(db)
        self.vendors = VendorRepository(db)
        self.assets = AssetRepository(db)

    async def list_records(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        vendor_id: Optional[uuid.UUID] = None,
        asset_id: Optional[uuid.UUID] = None,
    ) -> tuple[list[PurchaseRecord], int]:
        rows, total = await self.records.list_and_count(
            institution_id=institution_id,
            filters={"vendor_id": vendor_id, "asset_id": asset_id},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_record(
        self, record_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> PurchaseRecord:
        record = await self.records.get(record_id, institution_id=institution_id)
        if record is None:
            raise NotFoundException("Purchase record not found")
        return record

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

    async def _validate_asset(
        self, asset_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if asset_id is None:
            return
        if await self.assets.get(asset_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown asset_id",
                details=[{"field": "asset_id", "message": "Unknown asset id"}],
            )

    async def create_record(
        self,
        payload: PurchaseRecordCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> PurchaseRecord:
        await self._validate_vendor(payload.vendor_id, institution_id=institution_id)
        await self._validate_asset(payload.asset_id, institution_id=institution_id)

        record = PurchaseRecord(
            vendor_id=payload.vendor_id,
            asset_id=payload.asset_id,
            purchase_date=payload.purchase_date,
            amount=payload.amount,
            invoice_number=payload.invoice_number,
            quantity=payload.quantity,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.records.add(record)
        return await self.get_record(record.id, institution_id=institution_id)

    async def update_record(
        self,
        record_id: uuid.UUID,
        payload: PurchaseRecordUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> PurchaseRecord:
        record = await self.get_record(record_id, institution_id=institution_id)

        if payload.vendor_id is not None:
            await self._validate_vendor(
                payload.vendor_id, institution_id=institution_id
            )
            record.vendor_id = payload.vendor_id
        if payload.asset_id is not None:
            await self._validate_asset(payload.asset_id, institution_id=institution_id)
            record.asset_id = payload.asset_id
        if payload.purchase_date is not None:
            record.purchase_date = payload.purchase_date
        if payload.amount is not None:
            record.amount = payload.amount
        if payload.invoice_number is not None:
            record.invoice_number = payload.invoice_number
        if payload.quantity is not None:
            record.quantity = payload.quantity

        record.updated_by = actor_id
        await self.db.flush()
        return await self.get_record(record.id, institution_id=institution_id)

    async def delete_record(
        self,
        record_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        record = await self.get_record(record_id, institution_id=institution_id)
        await self.records.soft_delete(record, deleted_by=actor_id)
