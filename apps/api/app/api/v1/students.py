"""Student CRUD routes (permission-gated)."""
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
from app.schemas.student import StudentCreate, StudentOut, StudentUpdate
from app.services.student_service import StudentService
from app.utils.serializers import serialize_student

router = APIRouter(prefix="/students", tags=["students"])


@router.get("", response_model=PaginatedResponse[StudentOut])
async def list_students(
    params: PageParams = Depends(),
    program_id: Optional[uuid.UUID] = Query(None),
    enrollment_status: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("student:read")),
) -> dict:
    students, total = await StudentService(db).list_students(
        institution_id=current_user.institution_id,
        params=params,
        program_id=program_id,
        enrollment_status=enrollment_status,
        is_active=is_active,
    )
    return {
        "data": [serialize_student(s) for s in students],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[StudentOut], status_code=status.HTTP_201_CREATED
)
async def create_student(
    payload: StudentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("student:create")),
) -> dict:
    student = await StudentService(db).create_student(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": serialize_student(student)}


@router.get("/{student_id}", response_model=DataResponse[StudentOut])
async def get_student(
    student_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("student:read")),
) -> dict:
    student = await StudentService(db).get_student(
        student_id, institution_id=current_user.institution_id
    )
    return {"data": serialize_student(student)}


@router.patch("/{student_id}", response_model=DataResponse[StudentOut])
async def update_student(
    student_id: uuid.UUID,
    payload: StudentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("student:update")),
) -> dict:
    student = await StudentService(db).update_student(
        student_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_student(student)}


@router.delete("/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_student(
    student_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("student:delete")),
) -> Response:
    await StudentService(db).delete_student(
        student_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
