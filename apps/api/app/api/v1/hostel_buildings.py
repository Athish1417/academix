"""Hostel building CRUD routes (permission-gated)."""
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
from app.schemas.hostel_building import (
    HostelBuildingCreate,
    HostelBuildingOut,
    HostelBuildingUpdate,
)
from app.services.hostel_building_service import HostelBuildingService

router = APIRouter(prefix="/hostel-buildings", tags=["hostel-buildings"])


@router.get("", response_model=PaginatedResponse[HostelBuildingOut])
async def list_hostel_buildings(
    params: PageParams = Depends(),
    gender: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelbuilding:read")),
) -> dict:
    buildings, total = await HostelBuildingService(db).list_buildings(
        institution_id=current_user.institution_id,
        params=params,
        gender=gender,
    )
    return {
        "data": [HostelBuildingOut.model_validate(b) for b in buildings],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "",
    response_model=DataResponse[HostelBuildingOut],
    status_code=status.HTTP_201_CREATED,
)
async def create_hostel_building(
    payload: HostelBuildingCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelbuilding:create")),
) -> dict:
    building = await HostelBuildingService(db).create_building(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": HostelBuildingOut.model_validate(building)}


@router.get("/{building_id}", response_model=DataResponse[HostelBuildingOut])
async def get_hostel_building(
    building_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelbuilding:read")),
) -> dict:
    building = await HostelBuildingService(db).get_building(
        building_id, institution_id=current_user.institution_id
    )
    return {"data": HostelBuildingOut.model_validate(building)}


@router.patch("/{building_id}", response_model=DataResponse[HostelBuildingOut])
async def update_hostel_building(
    building_id: uuid.UUID,
    payload: HostelBuildingUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelbuilding:update")),
) -> dict:
    building = await HostelBuildingService(db).update_building(
        building_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": HostelBuildingOut.model_validate(building)}


@router.delete("/{building_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_hostel_building(
    building_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelbuilding:delete")),
) -> Response:
    await HostelBuildingService(db).delete_building(
        building_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
