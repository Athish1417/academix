"""Calendar event CRUD routes (permission-gated)."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.calendar_event import (
    CalendarEventCreate,
    CalendarEventOut,
    CalendarEventUpdate,
)
from app.schemas.common import DataResponse, PaginatedResponse
from app.services.calendar_event_service import CalendarEventService

router = APIRouter(prefix="/calendar-events", tags=["calendar-events"])


@router.get("", response_model=PaginatedResponse[CalendarEventOut])
async def list_calendar_events(
    params: PageParams = Depends(),
    event_type: Optional[str] = Query(None),
    is_holiday: Optional[bool] = Query(None),
    academic_year_id: Optional[uuid.UUID] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:read")),
) -> dict:
    events, total = await CalendarEventService(db).list_calendar_events(
        institution_id=current_user.institution_id,
        params=params,
        event_type=event_type,
        is_holiday=is_holiday,
        academic_year_id=academic_year_id,
        is_active=is_active,
    )
    return {
        "data": [CalendarEventOut.model_validate(e) for e in events],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "",
    response_model=DataResponse[CalendarEventOut],
    status_code=status.HTTP_201_CREATED,
)
async def create_calendar_event(
    payload: CalendarEventCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:create")),
) -> dict:
    event = await CalendarEventService(db).create_calendar_event(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": CalendarEventOut.model_validate(event)}


@router.get("/{event_id}", response_model=DataResponse[CalendarEventOut])
async def get_calendar_event(
    event_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:read")),
) -> dict:
    event = await CalendarEventService(db).get_calendar_event(
        event_id, institution_id=current_user.institution_id
    )
    return {"data": CalendarEventOut.model_validate(event)}


@router.patch("/{event_id}", response_model=DataResponse[CalendarEventOut])
async def update_calendar_event(
    event_id: uuid.UUID,
    payload: CalendarEventUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:update")),
) -> dict:
    event = await CalendarEventService(db).update_calendar_event(
        event_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": CalendarEventOut.model_validate(event)}


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_calendar_event(
    event_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:delete")),
) -> Response:
    await CalendarEventService(db).delete_calendar_event(
        event_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
