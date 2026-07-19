"""Attendance routes: CRUD + bulk marking + summary (permission-gated)."""
from __future__ import annotations

import uuid
from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.attendance import (
    AttendanceBulkMark,
    AttendanceRecordCreate,
    AttendanceRecordOut,
    AttendanceRecordUpdate,
    AttendanceSummary,
)
from app.schemas.common import DataResponse, PaginatedResponse
from app.services.attendance_service import AttendanceService

router = APIRouter(prefix="/attendance", tags=["attendance"])


@router.get("", response_model=PaginatedResponse[AttendanceRecordOut])
async def list_attendance(
    params: PageParams = Depends(),
    section_id: Optional[uuid.UUID] = Query(None),
    student_id: Optional[uuid.UUID] = Query(None),
    subject_id: Optional[uuid.UUID] = Query(None),
    attendance_date: Optional[date] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("attendance:read")),
) -> dict:
    records, total = await AttendanceService(db).list_records(
        institution_id=current_user.institution_id,
        params=params,
        section_id=section_id,
        student_id=student_id,
        subject_id=subject_id,
        attendance_date=attendance_date,
        status=status_filter,
    )
    return {
        "data": [AttendanceRecordOut.model_validate(r) for r in records],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "/bulk",
    response_model=DataResponse[list[AttendanceRecordOut]],
    status_code=status.HTTP_201_CREATED,
)
async def bulk_mark_attendance(
    payload: AttendanceBulkMark,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("attendance:create")),
) -> dict:
    records = await AttendanceService(db).bulk_mark(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": [AttendanceRecordOut.model_validate(r) for r in records]}


@router.get("/summary", response_model=DataResponse[AttendanceSummary])
async def attendance_summary(
    section_id: Optional[uuid.UUID] = Query(None),
    student_id: Optional[uuid.UUID] = Query(None),
    subject_id: Optional[uuid.UUID] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("attendance:read")),
) -> dict:
    summary = await AttendanceService(db).summary(
        institution_id=current_user.institution_id,
        section_id=section_id,
        student_id=student_id,
        subject_id=subject_id,
        date_from=date_from,
        date_to=date_to,
    )
    return {"data": summary}


@router.post(
    "", response_model=DataResponse[AttendanceRecordOut], status_code=status.HTTP_201_CREATED
)
async def create_attendance(
    payload: AttendanceRecordCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("attendance:create")),
) -> dict:
    record = await AttendanceService(db).create_record(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": AttendanceRecordOut.model_validate(record)}


@router.get("/{record_id}", response_model=DataResponse[AttendanceRecordOut])
async def get_attendance(
    record_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("attendance:read")),
) -> dict:
    record = await AttendanceService(db).get_record(
        record_id, institution_id=current_user.institution_id
    )
    return {"data": AttendanceRecordOut.model_validate(record)}


@router.patch("/{record_id}", response_model=DataResponse[AttendanceRecordOut])
async def update_attendance(
    record_id: uuid.UUID,
    payload: AttendanceRecordUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("attendance:update")),
) -> dict:
    record = await AttendanceService(db).update_record(
        record_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": AttendanceRecordOut.model_validate(record)}


@router.delete("/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_attendance(
    record_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("attendance:delete")),
) -> Response:
    await AttendanceService(db).delete_record(
        record_id, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
