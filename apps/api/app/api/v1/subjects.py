"""Subject CRUD routes (permission-gated)."""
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
from app.schemas.subject import SubjectCreate, SubjectOut, SubjectUpdate
from app.services.subject_service import SubjectService
from app.utils.serializers import serialize_subject

router = APIRouter(prefix="/subjects", tags=["subjects"])


@router.get("", response_model=PaginatedResponse[SubjectOut])
async def list_subjects(
    params: PageParams = Depends(),
    department_id: Optional[uuid.UUID] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("subject:read")),
) -> dict:
    subjects, total = await SubjectService(db).list_subjects(
        institution_id=current_user.institution_id,
        params=params,
        department_id=department_id,
        is_active=is_active,
    )
    return {
        "data": [serialize_subject(s) for s in subjects],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[SubjectOut], status_code=status.HTTP_201_CREATED
)
async def create_subject(
    payload: SubjectCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("subject:create")),
) -> dict:
    subject = await SubjectService(db).create_subject(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": serialize_subject(subject)}


@router.get("/{subject_id}", response_model=DataResponse[SubjectOut])
async def get_subject(
    subject_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("subject:read")),
) -> dict:
    subject = await SubjectService(db).get_subject(
        subject_id, institution_id=current_user.institution_id
    )
    return {"data": serialize_subject(subject)}


@router.patch("/{subject_id}", response_model=DataResponse[SubjectOut])
async def update_subject(
    subject_id: uuid.UUID,
    payload: SubjectUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("subject:update")),
) -> dict:
    subject = await SubjectService(db).update_subject(
        subject_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_subject(subject)}


@router.delete("/{subject_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_subject(
    subject_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("subject:delete")),
) -> Response:
    await SubjectService(db).delete_subject(
        subject_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
