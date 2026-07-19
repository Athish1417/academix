"""Grade scale CRUD routes (permission-gated)."""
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
from app.schemas.grade_scale import (
    GradeScaleCreate,
    GradeScaleOut,
    GradeScaleUpdate,
)
from app.services.grade_scale_service import GradeScaleService

router = APIRouter(prefix="/grade-scales", tags=["grade-scales"])


@router.get("", response_model=PaginatedResponse[GradeScaleOut])
async def list_grade_scales(
    params: PageParams = Depends(),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:read")),
) -> dict:
    scales, total = await GradeScaleService(db).list_grade_scales(
        institution_id=current_user.institution_id,
        params=params,
        is_active=is_active,
    )
    return {
        "data": [GradeScaleOut.model_validate(s) for s in scales],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[GradeScaleOut], status_code=status.HTTP_201_CREATED
)
async def create_grade_scale(
    payload: GradeScaleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:create")),
) -> dict:
    scale = await GradeScaleService(db).create_grade_scale(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": GradeScaleOut.model_validate(scale)}


@router.get("/{scale_id}", response_model=DataResponse[GradeScaleOut])
async def get_grade_scale(
    scale_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:read")),
) -> dict:
    scale = await GradeScaleService(db).get_grade_scale(
        scale_id, institution_id=current_user.institution_id
    )
    return {"data": GradeScaleOut.model_validate(scale)}


@router.patch("/{scale_id}", response_model=DataResponse[GradeScaleOut])
async def update_grade_scale(
    scale_id: uuid.UUID,
    payload: GradeScaleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:update")),
) -> dict:
    scale = await GradeScaleService(db).update_grade_scale(
        scale_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": GradeScaleOut.model_validate(scale)}


@router.delete("/{scale_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_grade_scale(
    scale_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("exam:delete")),
) -> Response:
    await GradeScaleService(db).delete_grade_scale(
        scale_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
