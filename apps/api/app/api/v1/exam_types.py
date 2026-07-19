"""Exam type CRUD routes (permission-gated)."""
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
from app.schemas.exam_type import ExamTypeCreate, ExamTypeOut, ExamTypeUpdate
from app.services.exam_type_service import ExamTypeService

router = APIRouter(prefix="/exam-types", tags=["exam-types"])


@router.get("", response_model=PaginatedResponse[ExamTypeOut])
async def list_exam_types(
    params: PageParams = Depends(),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:read")),
) -> dict:
    exam_types, total = await ExamTypeService(db).list_exam_types(
        institution_id=current_user.institution_id,
        params=params,
        is_active=is_active,
    )
    return {
        "data": [ExamTypeOut.model_validate(e) for e in exam_types],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[ExamTypeOut], status_code=status.HTTP_201_CREATED
)
async def create_exam_type(
    payload: ExamTypeCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:create")),
) -> dict:
    exam_type = await ExamTypeService(db).create_exam_type(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": ExamTypeOut.model_validate(exam_type)}


@router.get("/{exam_type_id}", response_model=DataResponse[ExamTypeOut])
async def get_exam_type(
    exam_type_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:read")),
) -> dict:
    exam_type = await ExamTypeService(db).get_exam_type(
        exam_type_id, institution_id=current_user.institution_id
    )
    return {"data": ExamTypeOut.model_validate(exam_type)}


@router.patch("/{exam_type_id}", response_model=DataResponse[ExamTypeOut])
async def update_exam_type(
    exam_type_id: uuid.UUID,
    payload: ExamTypeUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:update")),
) -> dict:
    exam_type = await ExamTypeService(db).update_exam_type(
        exam_type_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": ExamTypeOut.model_validate(exam_type)}


@router.delete("/{exam_type_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_exam_type(
    exam_type_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:delete")),
) -> Response:
    await ExamTypeService(db).delete_exam_type(
        exam_type_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
