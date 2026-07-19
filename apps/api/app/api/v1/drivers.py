"""Driver CRUD routes (permission-gated)."""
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
from app.schemas.driver import DriverCreate, DriverOut, DriverUpdate
from app.services.driver_service import DriverService

router = APIRouter(prefix="/drivers", tags=["drivers"])


@router.get("", response_model=PaginatedResponse[DriverOut])
async def list_drivers(
    params: PageParams = Depends(),
    status_filter: Optional[str] = Query(None, alias="status"),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("driver:read")),
) -> dict:
    drivers, total = await DriverService(db).list_drivers(
        institution_id=current_user.institution_id,
        params=params,
        status=status_filter,
        is_active=is_active,
    )
    return {
        "data": [DriverOut.model_validate(d) for d in drivers],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[DriverOut], status_code=status.HTTP_201_CREATED
)
async def create_driver(
    payload: DriverCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("driver:create")),
) -> dict:
    driver = await DriverService(db).create_driver(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": DriverOut.model_validate(driver)}


@router.get("/{driver_id}", response_model=DataResponse[DriverOut])
async def get_driver(
    driver_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("driver:read")),
) -> dict:
    driver = await DriverService(db).get_driver(
        driver_id, institution_id=current_user.institution_id
    )
    return {"data": DriverOut.model_validate(driver)}


@router.patch("/{driver_id}", response_model=DataResponse[DriverOut])
async def update_driver(
    driver_id: uuid.UUID,
    payload: DriverUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("driver:update")),
) -> dict:
    driver = await DriverService(db).update_driver(
        driver_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": DriverOut.model_validate(driver)}


@router.delete("/{driver_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_driver(
    driver_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("driver:delete")),
) -> Response:
    await DriverService(db).delete_driver(
        driver_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
