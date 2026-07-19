"""Vendor CRUD routes (permission-gated)."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.common import DataResponse, PaginatedResponse
from app.schemas.vendor import VendorCreate, VendorOut, VendorUpdate
from app.services.vendor_service import VendorService

router = APIRouter(prefix="/vendors", tags=["vendors"])


@router.get("", response_model=PaginatedResponse[VendorOut])
async def list_vendors(
    params: PageParams = Depends(),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("vendor:read")),
) -> dict:
    vendors, total = await VendorService(db).list_vendors(
        institution_id=current_user.institution_id,
        params=params,
        is_active=is_active,
    )
    return {
        "data": [VendorOut.model_validate(v) for v in vendors],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[VendorOut], status_code=status.HTTP_201_CREATED
)
async def create_vendor(
    payload: VendorCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("vendor:create")),
) -> dict:
    vendor = await VendorService(db).create_vendor(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": VendorOut.model_validate(vendor)}


@router.get("/{vendor_id}", response_model=DataResponse[VendorOut])
async def get_vendor(
    vendor_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("vendor:read")),
) -> dict:
    vendor = await VendorService(db).get_vendor(
        vendor_id, institution_id=current_user.institution_id
    )
    return {"data": VendorOut.model_validate(vendor)}


@router.patch("/{vendor_id}", response_model=DataResponse[VendorOut])
async def update_vendor(
    vendor_id: uuid.UUID,
    payload: VendorUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("vendor:update")),
) -> dict:
    vendor = await VendorService(db).update_vendor(
        vendor_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": VendorOut.model_validate(vendor)}


@router.delete("/{vendor_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_vendor(
    vendor_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("vendor:delete")),
) -> Response:
    await VendorService(db).delete_vendor(
        vendor_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
