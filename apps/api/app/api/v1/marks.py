"""Marks routes: list + bulk entry + report card (permission-gated)."""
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
from app.schemas.mark import MarksBulkEntry, MarkOut, ReportCard
from app.services.mark_service import MarkService

router = APIRouter(prefix="/marks", tags=["marks"])


@router.get("", response_model=PaginatedResponse[MarkOut])
async def list_marks(
    params: PageParams = Depends(),
    exam_schedule_id: Optional[uuid.UUID] = Query(None),
    student_id: Optional[uuid.UUID] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("mark:read")),
) -> dict:
    marks, total = await MarkService(db).list_marks(
        institution_id=current_user.institution_id,
        params=params,
        exam_schedule_id=exam_schedule_id,
        student_id=student_id,
    )
    return {
        "data": [MarkOut.model_validate(m) for m in marks],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "/bulk",
    response_model=DataResponse[list[MarkOut]],
    status_code=status.HTTP_201_CREATED,
)
async def enter_marks(
    payload: MarksBulkEntry,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("mark:create")),
) -> dict:
    marks = await MarkService(db).enter_marks(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": [MarkOut.model_validate(m) for m in marks]}


@router.get(
    "/report/{exam_id}/{student_id}", response_model=DataResponse[ReportCard]
)
async def report_card(
    exam_id: uuid.UUID,
    student_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("mark:read")),
) -> dict:
    report = await MarkService(db).report_card(
        exam_id=exam_id,
        student_id=student_id,
        institution_id=current_user.institution_id,
    )
    return {"data": report}


@router.delete("/{mark_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_mark(
    mark_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("mark:delete")),
) -> Response:
    await MarkService(db).delete_mark(
        mark_id, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
