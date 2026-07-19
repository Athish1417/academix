"""Timetable slot CRUD routes (permission-gated)."""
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
from app.schemas.timetable import (
    TimetableSlotCreate,
    TimetableSlotOut,
    TimetableSlotUpdate,
)
from app.services.timetable_service import TimetableService

router = APIRouter(prefix="/timetable-slots", tags=["timetable"])


@router.get("", response_model=PaginatedResponse[TimetableSlotOut])
async def list_timetable_slots(
    params: PageParams = Depends(),
    section_id: Optional[uuid.UUID] = Query(None),
    teacher_id: Optional[uuid.UUID] = Query(None),
    room_id: Optional[uuid.UUID] = Query(None),
    day_of_week: Optional[int] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("timetable:read")),
) -> dict:
    slots, total = await TimetableService(db).list_slots(
        institution_id=current_user.institution_id,
        params=params,
        section_id=section_id,
        teacher_id=teacher_id,
        room_id=room_id,
        day_of_week=day_of_week,
    )
    return {
        "data": [TimetableSlotOut.model_validate(s) for s in slots],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "",
    response_model=DataResponse[TimetableSlotOut],
    status_code=status.HTTP_201_CREATED,
)
async def create_timetable_slot(
    payload: TimetableSlotCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("timetable:create")),
) -> dict:
    slot = await TimetableService(db).create_slot(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": TimetableSlotOut.model_validate(slot)}


@router.get("/{slot_id}", response_model=DataResponse[TimetableSlotOut])
async def get_timetable_slot(
    slot_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("timetable:read")),
) -> dict:
    slot = await TimetableService(db).get_slot(
        slot_id, institution_id=current_user.institution_id
    )
    return {"data": TimetableSlotOut.model_validate(slot)}


@router.patch("/{slot_id}", response_model=DataResponse[TimetableSlotOut])
async def update_timetable_slot(
    slot_id: uuid.UUID,
    payload: TimetableSlotUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("timetable:update")),
) -> dict:
    slot = await TimetableService(db).update_slot(
        slot_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": TimetableSlotOut.model_validate(slot)}


@router.delete("/{slot_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_timetable_slot(
    slot_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("timetable:delete")),
) -> Response:
    await TimetableService(db).delete_slot(
        slot_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
