"""Route stop CRUD routes (permission-gated; guarded by `route` resource)."""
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
from app.schemas.route_stop import RouteStopCreate, RouteStopOut, RouteStopUpdate
from app.services.route_stop_service import RouteStopService

router = APIRouter(prefix="/route-stops", tags=["route-stops"])


@router.get("", response_model=PaginatedResponse[RouteStopOut])
async def list_route_stops(
    params: PageParams = Depends(),
    route_id: Optional[uuid.UUID] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("route:read")),
) -> dict:
    stops, total = await RouteStopService(db).list_stops(
        institution_id=current_user.institution_id,
        params=params,
        route_id=route_id,
        is_active=is_active,
    )
    return {
        "data": [RouteStopOut.model_validate(s) for s in stops],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[RouteStopOut], status_code=status.HTTP_201_CREATED
)
async def create_route_stop(
    payload: RouteStopCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("route:create")),
) -> dict:
    stop = await RouteStopService(db).create_stop(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": RouteStopOut.model_validate(stop)}


@router.get("/{stop_id}", response_model=DataResponse[RouteStopOut])
async def get_route_stop(
    stop_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("route:read")),
) -> dict:
    stop = await RouteStopService(db).get_stop(
        stop_id, institution_id=current_user.institution_id
    )
    return {"data": RouteStopOut.model_validate(stop)}


@router.patch("/{stop_id}", response_model=DataResponse[RouteStopOut])
async def update_route_stop(
    stop_id: uuid.UUID,
    payload: RouteStopUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("route:update")),
) -> dict:
    stop = await RouteStopService(db).update_stop(
        stop_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": RouteStopOut.model_validate(stop)}


@router.delete("/{stop_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_route_stop(
    stop_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("route:delete")),
) -> Response:
    await RouteStopService(db).delete_stop(
        stop_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
