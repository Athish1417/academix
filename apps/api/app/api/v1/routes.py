"""Route CRUD routes (permission-gated)."""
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
from app.schemas.route import RouteCreate, RouteOut, RouteUpdate
from app.services.route_service import RouteService

router = APIRouter(prefix="/routes", tags=["routes"])


@router.get("", response_model=PaginatedResponse[RouteOut])
async def list_routes(
    params: PageParams = Depends(),
    vehicle_id: Optional[uuid.UUID] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("route:read")),
) -> dict:
    routes, total = await RouteService(db).list_routes(
        institution_id=current_user.institution_id,
        params=params,
        vehicle_id=vehicle_id,
        is_active=is_active,
    )
    return {
        "data": [RouteOut.model_validate(r) for r in routes],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[RouteOut], status_code=status.HTTP_201_CREATED
)
async def create_route(
    payload: RouteCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("route:create")),
) -> dict:
    route = await RouteService(db).create_route(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": RouteOut.model_validate(route)}


@router.get("/{route_id}", response_model=DataResponse[RouteOut])
async def get_route(
    route_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("route:read")),
) -> dict:
    route = await RouteService(db).get_route(
        route_id, institution_id=current_user.institution_id
    )
    return {"data": RouteOut.model_validate(route)}


@router.patch("/{route_id}", response_model=DataResponse[RouteOut])
async def update_route(
    route_id: uuid.UUID,
    payload: RouteUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("route:update")),
) -> dict:
    route = await RouteService(db).update_route(
        route_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": RouteOut.model_validate(route)}


@router.delete("/{route_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_route(
    route_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("route:delete")),
) -> Response:
    await RouteService(db).delete_route(
        route_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
