"""Vehicle CRUD routes (permission-gated)."""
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
from app.schemas.vehicle import VehicleCreate, VehicleOut, VehicleUpdate
from app.services.vehicle_service import VehicleService

router = APIRouter(prefix="/vehicles", tags=["vehicles"])


@router.get("", response_model=PaginatedResponse[VehicleOut])
async def list_vehicles(
    params: PageParams = Depends(),
    status_filter: Optional[str] = Query(None, alias="status"),
    driver_id: Optional[uuid.UUID] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("vehicle:read")),
) -> dict:
    vehicles, total = await VehicleService(db).list_vehicles(
        institution_id=current_user.institution_id,
        params=params,
        status=status_filter,
        driver_id=driver_id,
        is_active=is_active,
    )
    return {
        "data": [VehicleOut.model_validate(v) for v in vehicles],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[VehicleOut], status_code=status.HTTP_201_CREATED
)
async def create_vehicle(
    payload: VehicleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("vehicle:create")),
) -> dict:
    vehicle = await VehicleService(db).create_vehicle(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": VehicleOut.model_validate(vehicle)}


@router.get("/{vehicle_id}", response_model=DataResponse[VehicleOut])
async def get_vehicle(
    vehicle_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("vehicle:read")),
) -> dict:
    vehicle = await VehicleService(db).get_vehicle(
        vehicle_id, institution_id=current_user.institution_id
    )
    return {"data": VehicleOut.model_validate(vehicle)}


@router.patch("/{vehicle_id}", response_model=DataResponse[VehicleOut])
async def update_vehicle(
    vehicle_id: uuid.UUID,
    payload: VehicleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("vehicle:update")),
) -> dict:
    vehicle = await VehicleService(db).update_vehicle(
        vehicle_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": VehicleOut.model_validate(vehicle)}


@router.delete("/{vehicle_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_vehicle(
    vehicle_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("vehicle:delete")),
) -> Response:
    await VehicleService(db).delete_vehicle(
        vehicle_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
