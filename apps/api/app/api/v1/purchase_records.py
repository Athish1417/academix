"""Purchase record CRUD routes (gated by the `asset` permission)."""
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
from app.schemas.purchase_record import (
    PurchaseRecordCreate,
    PurchaseRecordOut,
    PurchaseRecordUpdate,
)
from app.services.purchase_record_service import PurchaseRecordService

router = APIRouter(prefix="/purchase-records", tags=["purchase-records"])


@router.get("", response_model=PaginatedResponse[PurchaseRecordOut])
async def list_purchase_records(
    params: PageParams = Depends(),
    vendor_id: Optional[uuid.UUID] = Query(None),
    asset_id: Optional[uuid.UUID] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("asset:read")),
) -> dict:
    records, total = await PurchaseRecordService(db).list_records(
        institution_id=current_user.institution_id,
        params=params,
        vendor_id=vendor_id,
        asset_id=asset_id,
    )
    return {
        "data": [PurchaseRecordOut.model_validate(r) for r in records],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "",
    response_model=DataResponse[PurchaseRecordOut],
    status_code=status.HTTP_201_CREATED,
)
async def create_purchase_record(
    payload: PurchaseRecordCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("asset:create")),
) -> dict:
    record = await PurchaseRecordService(db).create_record(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": PurchaseRecordOut.model_validate(record)}


@router.get("/{record_id}", response_model=DataResponse[PurchaseRecordOut])
async def get_purchase_record(
    record_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("asset:read")),
) -> dict:
    record = await PurchaseRecordService(db).get_record(
        record_id, institution_id=current_user.institution_id
    )
    return {"data": PurchaseRecordOut.model_validate(record)}


@router.patch("/{record_id}", response_model=DataResponse[PurchaseRecordOut])
async def update_purchase_record(
    record_id: uuid.UUID,
    payload: PurchaseRecordUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("asset:update")),
) -> dict:
    record = await PurchaseRecordService(db).update_record(
        record_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": PurchaseRecordOut.model_validate(record)}


@router.delete("/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_purchase_record(
    record_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("asset:delete")),
) -> Response:
    await PurchaseRecordService(db).delete_record(
        record_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
