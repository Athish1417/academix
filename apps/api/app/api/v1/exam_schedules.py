"""Exam schedule CRUD routes (permission-gated)."""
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
from app.schemas.exam_schedule import (
    ExamScheduleCreate,
    ExamScheduleOut,
    ExamScheduleUpdate,
)
from app.services.exam_schedule_service import ExamScheduleService

router = APIRouter(prefix="/exam-schedules", tags=["exam-schedules"])


@router.get("", response_model=PaginatedResponse[ExamScheduleOut])
async def list_exam_schedules(
    params: PageParams = Depends(),
    exam_id: Optional[uuid.UUID] = Query(None),
    section_id: Optional[uuid.UUID] = Query(None),
    subject_id: Optional[uuid.UUID] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:read")),
) -> dict:
    schedules, total = await ExamScheduleService(db).list_exam_schedules(
        institution_id=current_user.institution_id,
        params=params,
        exam_id=exam_id,
        section_id=section_id,
        subject_id=subject_id,
        is_active=is_active,
    )
    return {
        "data": [ExamScheduleOut.model_validate(s) for s in schedules],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "",
    response_model=DataResponse[ExamScheduleOut],
    status_code=status.HTTP_201_CREATED,
)
async def create_exam_schedule(
    payload: ExamScheduleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:create")),
) -> dict:
    schedule = await ExamScheduleService(db).create_exam_schedule(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": ExamScheduleOut.model_validate(schedule)}


@router.get("/{schedule_id}", response_model=DataResponse[ExamScheduleOut])
async def get_exam_schedule(
    schedule_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:read")),
) -> dict:
    schedule = await ExamScheduleService(db).get_exam_schedule(
        schedule_id, institution_id=current_user.institution_id
    )
    return {"data": ExamScheduleOut.model_validate(schedule)}


@router.patch("/{schedule_id}", response_model=DataResponse[ExamScheduleOut])
async def update_exam_schedule(
    schedule_id: uuid.UUID,
    payload: ExamScheduleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:update")),
) -> dict:
    schedule = await ExamScheduleService(db).update_exam_schedule(
        schedule_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": ExamScheduleOut.model_validate(schedule)}


@router.delete("/{schedule_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_exam_schedule(
    schedule_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:delete")),
) -> Response:
    await ExamScheduleService(db).delete_exam_schedule(
        schedule_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
