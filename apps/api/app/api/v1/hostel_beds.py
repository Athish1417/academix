"""Hostel bed CRUD routes (permission-gated)."""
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
from app.schemas.hostel_bed import HostelBedCreate, HostelBedOut, HostelBedUpdate
from app.services.hostel_bed_service import HostelBedService

router = APIRouter(prefix="/hostel-beds", tags=["hostel-beds"])


@router.get("", response_model=PaginatedResponse[HostelBedOut])
async def list_hostel_beds(
    params: PageParams = Depends(),
    hostel_room_id: Optional[uuid.UUID] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelroom:read")),
) -> dict:
    beds, total = await HostelBedService(db).list_beds(
        institution_id=current_user.institution_id,
        params=params,
        hostel_room_id=hostel_room_id,
        status=status_filter,
    )
    return {
        "data": [HostelBedOut.model_validate(b) for b in beds],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "",
    response_model=DataResponse[HostelBedOut],
    status_code=status.HTTP_201_CREATED,
)
async def create_hostel_bed(
    payload: HostelBedCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelroom:create")),
) -> dict:
    bed = await HostelBedService(db).create_bed(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": HostelBedOut.model_validate(bed)}


@router.get("/{bed_id}", response_model=DataResponse[HostelBedOut])
async def get_hostel_bed(
    bed_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelroom:read")),
) -> dict:
    bed = await HostelBedService(db).get_bed(
        bed_id, institution_id=current_user.institution_id
    )
    return {"data": HostelBedOut.model_validate(bed)}


@router.patch("/{bed_id}", response_model=DataResponse[HostelBedOut])
async def update_hostel_bed(
    bed_id: uuid.UUID,
    payload: HostelBedUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelroom:update")),
) -> dict:
    bed = await HostelBedService(db).update_bed(
        bed_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": HostelBedOut.model_validate(bed)}


@router.delete("/{bed_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_hostel_bed(
    bed_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelroom:delete")),
) -> Response:
    await HostelBedService(db).delete_bed(
        bed_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
