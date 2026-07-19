"""Vendor business logic: unique code + CRUD."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException
from app.core.pagination import PageParams
from app.models.vendor import Vendor
from app.repositories.vendor_repo import VendorRepository
from app.schemas.vendor import VendorCreate, VendorUpdate

_SEARCH_FIELDS = ("name", "code", "contact_person")


class VendorService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.vendors = VendorRepository(db)

    async def list_vendors(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Vendor], int]:
        rows, total = await self.vendors.list_and_count(
            institution_id=institution_id,
            filters={"is_active": is_active},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_vendor(
        self, vendor_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Vendor:
        vendor = await self.vendors.get(vendor_id, institution_id=institution_id)
        if vendor is None:
            raise NotFoundException("Vendor not found")
        return vendor

    async def create_vendor(
        self,
        payload: VendorCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Vendor:
        if await self.vendors.get_by_code(payload.code, institution_id=institution_id):
            raise ConflictException("A vendor with this code already exists")
        vendor = Vendor(
            name=payload.name,
            code=payload.code,
            contact_person=payload.contact_person,
            phone=payload.phone,
            email=payload.email,
            address=payload.address,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.vendors.add(vendor)
        return await self.get_vendor(vendor.id, institution_id=institution_id)

    async def update_vendor(
        self,
        vendor_id: uuid.UUID,
        payload: VendorUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Vendor:
        vendor = await self.get_vendor(vendor_id, institution_id=institution_id)

        if payload.code is not None and payload.code.lower() != vendor.code.lower():
            if await self.vendors.get_by_code(
                payload.code, institution_id=institution_id
            ):
                raise ConflictException("A vendor with this code already exists")
            vendor.code = payload.code
        if payload.name is not None:
            vendor.name = payload.name
        if payload.contact_person is not None:
            vendor.contact_person = payload.contact_person
        if payload.phone is not None:
            vendor.phone = payload.phone
        if payload.email is not None:
            vendor.email = payload.email
        if payload.address is not None:
            vendor.address = payload.address
        if payload.is_active is not None:
            vendor.is_active = payload.is_active

        vendor.updated_by = actor_id
        await self.db.flush()
        return await self.get_vendor(vendor.id, institution_id=institution_id)

    async def delete_vendor(
        self,
        vendor_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        vendor = await self.get_vendor(vendor_id, institution_id=institution_id)
        await self.vendors.soft_delete(vendor, deleted_by=actor_id)
