"""Exam CRUD routes (permission-gated)."""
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
from app.schemas.exam import ExamCreate, ExamOut, ExamUpdate
from app.services.exam_service import ExamService

router = APIRouter(prefix="/exams", tags=["exams"])


@router.get("", response_model=PaginatedResponse[ExamOut])
async def list_exams(
    params: PageParams = Depends(),
    status_filter: Optional[str] = Query(None, alias="status"),
    exam_type_id: Optional[uuid.UUID] = Query(None),
    academic_year_id: Optional[uuid.UUID] = Query(None),
    program_id: Optional[uuid.UUID] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:read")),
) -> dict:
    exams, total = await ExamService(db).list_exams(
        institution_id=current_user.institution_id,
        params=params,
        status=status_filter,
        exam_type_id=exam_type_id,
        academic_year_id=academic_year_id,
        program_id=program_id,
        is_active=is_active,
    )
    return {
        "data": [ExamOut.model_validate(e) for e in exams],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[ExamOut], status_code=status.HTTP_201_CREATED
)
async def create_exam(
    payload: ExamCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:create")),
) -> dict:
    exam = await ExamService(db).create_exam(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": ExamOut.model_validate(exam)}


@router.get("/{exam_id}", response_model=DataResponse[ExamOut])
async def get_exam(
    exam_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:read")),
) -> dict:
    exam = await ExamService(db).get_exam(
        exam_id, institution_id=current_user.institution_id
    )
    return {"data": ExamOut.model_validate(exam)}


@router.patch("/{exam_id}", response_model=DataResponse[ExamOut])
async def update_exam(
    exam_id: uuid.UUID,
    payload: ExamUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:update")),
) -> dict:
    exam = await ExamService(db).update_exam(
        exam_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": ExamOut.model_validate(exam)}


@router.delete("/{exam_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_exam(
    exam_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:delete")),
) -> Response:
    await ExamService(db).delete_exam(
        exam_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
