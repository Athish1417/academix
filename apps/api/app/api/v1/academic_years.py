"""Academic year CRUD routes (permission-gated)."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.academic_year import (
    AcademicYearCreate,
    AcademicYearOut,
    AcademicYearUpdate,
)
from app.schemas.common import DataResponse, PaginatedResponse
from app.services.academic_year_service import AcademicYearService

router = APIRouter(prefix="/academic-years", tags=["academic-years"])


@router.get("", response_model=PaginatedResponse[AcademicYearOut])
async def list_academic_years(
    params: PageParams = Depends(),
    is_active: Optional[bool] = Query(None),
    deleted: bool = Query(False, description="List soft-deleted academic years only"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:read")),
) -> dict:
    years, total = await AcademicYearService(db).list_years(
        institution_id=current_user.institution_id,
        params=params,
        is_active=is_active,
        deleted_only=deleted,
    )
    return {
        "data": [AcademicYearOut.model_validate(y) for y in years],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[AcademicYearOut], status_code=status.HTTP_201_CREATED
)
async def create_academic_year(
    payload: AcademicYearCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:create")),
) -> dict:
    year = await AcademicYearService(db).create_year(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": AcademicYearOut.model_validate(year)}


@router.get("/{academic_year_id}", response_model=DataResponse[AcademicYearOut])
async def get_academic_year(
    academic_year_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:read")),
) -> dict:
    year = await AcademicYearService(db).get_year(
        academic_year_id, institution_id=current_user.institution_id
    )
    return {"data": AcademicYearOut.model_validate(year)}


@router.patch("/{academic_year_id}", response_model=DataResponse[AcademicYearOut])
async def update_academic_year(
    academic_year_id: uuid.UUID,
    payload: AcademicYearUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:update")),
) -> dict:
    year = await AcademicYearService(db).update_year(
        academic_year_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": AcademicYearOut.model_validate(year)}


@router.delete("/{academic_year_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_academic_year(
    academic_year_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:delete")),
) -> Response:
    await AcademicYearService(db).delete_year(
        academic_year_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{academic_year_id}/restore", response_model=DataResponse[AcademicYearOut])
async def restore_academic_year(
    academic_year_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:delete")),
) -> dict:
    year = await AcademicYearService(db).restore_year(
        academic_year_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": AcademicYearOut.model_validate(year)}


@router.post("/{academic_year_id}/activate", response_model=DataResponse[AcademicYearOut])
async def activate_academic_year(
    academic_year_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:update")),
) -> dict:
    year = await AcademicYearService(db).set_active(
        academic_year_id,
        True,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": AcademicYearOut.model_validate(year)}


@router.post("/{academic_year_id}/deactivate", response_model=DataResponse[AcademicYearOut])
async def deactivate_academic_year(
    academic_year_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:update")),
) -> dict:
    year = await AcademicYearService(db).set_active(
        academic_year_id,
        False,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": AcademicYearOut.model_validate(year)}


@router.post("/{academic_year_id}/set-current", response_model=DataResponse[AcademicYearOut])
async def set_current_academic_year(
    academic_year_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:update")),
) -> dict:
    year = await AcademicYearService(db).set_current(
        academic_year_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": AcademicYearOut.model_validate(year)}
