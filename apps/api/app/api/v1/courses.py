"""Course CRUD routes (permission-gated)."""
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
from app.schemas.course import CourseCreate, CourseOut, CourseUpdate
from app.services.course_service import CourseService
from app.utils.serializers import serialize_course

router = APIRouter(prefix="/courses", tags=["courses"])


@router.get("", response_model=PaginatedResponse[CourseOut])
async def list_courses(
    params: PageParams = Depends(),
    program_id: Optional[uuid.UUID] = Query(None),
    subject_id: Optional[uuid.UUID] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("course:read")),
) -> dict:
    courses, total = await CourseService(db).list_courses(
        institution_id=current_user.institution_id,
        params=params,
        program_id=program_id,
        subject_id=subject_id,
        is_active=is_active,
    )
    return {
        "data": [serialize_course(c) for c in courses],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[CourseOut], status_code=status.HTTP_201_CREATED
)
async def create_course(
    payload: CourseCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("course:create")),
) -> dict:
    course = await CourseService(db).create_course(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": serialize_course(course)}


@router.get("/{course_id}", response_model=DataResponse[CourseOut])
async def get_course(
    course_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("course:read")),
) -> dict:
    course = await CourseService(db).get_course(
        course_id, institution_id=current_user.institution_id
    )
    return {"data": serialize_course(course)}


@router.patch("/{course_id}", response_model=DataResponse[CourseOut])
async def update_course(
    course_id: uuid.UUID,
    payload: CourseUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("course:update")),
) -> dict:
    course = await CourseService(db).update_course(
        course_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_course(course)}


@router.delete("/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_course(
    course_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("course:delete")),
) -> Response:
    await CourseService(db).delete_course(
        course_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
