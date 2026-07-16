"""Teacher CRUD routes (permission-gated)."""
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
from app.schemas.teacher import TeacherCreate, TeacherOut, TeacherUpdate
from app.services.teacher_service import TeacherService
from app.utils.serializers import serialize_teacher

router = APIRouter(prefix="/teachers", tags=["teachers"])


@router.get("", response_model=PaginatedResponse[TeacherOut])
async def list_teachers(
    params: PageParams = Depends(),
    department_id: Optional[uuid.UUID] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("teacher:read")),
) -> dict:
    teachers, total = await TeacherService(db).list_teachers(
        institution_id=current_user.institution_id,
        params=params,
        department_id=department_id,
        status=status_filter,
        is_active=is_active,
    )
    return {
        "data": [serialize_teacher(t) for t in teachers],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[TeacherOut], status_code=status.HTTP_201_CREATED
)
async def create_teacher(
    payload: TeacherCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("teacher:create")),
) -> dict:
    teacher = await TeacherService(db).create_teacher(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": serialize_teacher(teacher)}


@router.get("/{teacher_id}", response_model=DataResponse[TeacherOut])
async def get_teacher(
    teacher_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("teacher:read")),
) -> dict:
    teacher = await TeacherService(db).get_teacher(
        teacher_id, institution_id=current_user.institution_id
    )
    return {"data": serialize_teacher(teacher)}


@router.patch("/{teacher_id}", response_model=DataResponse[TeacherOut])
async def update_teacher(
    teacher_id: uuid.UUID,
    payload: TeacherUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("teacher:update")),
) -> dict:
    teacher = await TeacherService(db).update_teacher(
        teacher_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_teacher(teacher)}


@router.delete("/{teacher_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_teacher(
    teacher_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("teacher:delete")),
) -> Response:
    await TeacherService(db).delete_teacher(
        teacher_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
