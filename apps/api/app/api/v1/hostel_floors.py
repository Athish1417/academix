"""Hostel floor CRUD routes (permission-gated)."""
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
from app.schemas.hostel_floor import (
    HostelFloorCreate,
    HostelFloorOut,
    HostelFloorUpdate,
)
from app.services.hostel_floor_service import HostelFloorService

router = APIRouter(prefix="/hostel-floors", tags=["hostel-floors"])


@router.get("", response_model=PaginatedResponse[HostelFloorOut])
async def list_hostel_floors(
    params: PageParams = Depends(),
    hostel_building_id: Optional[uuid.UUID] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelbuilding:read")),
) -> dict:
    floors, total = await HostelFloorService(db).list_floors(
        institution_id=current_user.institution_id,
        params=params,
        hostel_building_id=hostel_building_id,
    )
    return {
        "data": [HostelFloorOut.model_validate(f) for f in floors],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "",
    response_model=DataResponse[HostelFloorOut],
    status_code=status.HTTP_201_CREATED,
)
async def create_hostel_floor(
    payload: HostelFloorCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelbuilding:create")),
) -> dict:
    floor = await HostelFloorService(db).create_floor(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": HostelFloorOut.model_validate(floor)}


@router.get("/{floor_id}", response_model=DataResponse[HostelFloorOut])
async def get_hostel_floor(
    floor_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelbuilding:read")),
) -> dict:
    floor = await HostelFloorService(db).get_floor(
        floor_id, institution_id=current_user.institution_id
    )
    return {"data": HostelFloorOut.model_validate(floor)}


@router.patch("/{floor_id}", response_model=DataResponse[HostelFloorOut])
async def update_hostel_floor(
    floor_id: uuid.UUID,
    payload: HostelFloorUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelbuilding:update")),
) -> dict:
    floor = await HostelFloorService(db).update_floor(
        floor_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": HostelFloorOut.model_validate(floor)}


@router.delete("/{floor_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_hostel_floor(
    floor_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelbuilding:delete")),
) -> Response:
    await HostelFloorService(db).delete_floor(
        floor_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
