"""Admission routes: CRUD + application pipeline transitions (permission-gated)."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.admission import (
    AdmissionCreate,
    AdmissionDecisionIn,
    AdmissionEnrollIn,
    AdmissionOut,
    AdmissionUpdate,
)
from app.schemas.common import DataResponse, PaginatedResponse
from app.services.admission_service import AdmissionService
from app.utils.serializers import serialize_admission

router = APIRouter(prefix="/admissions", tags=["admissions"])


@router.get("", response_model=PaginatedResponse[AdmissionOut])
async def list_admissions(
    params: PageParams = Depends(),
    status_filter: Optional[str] = Query(None, alias="status"),
    program_id: Optional[uuid.UUID] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("admission:read")),
) -> dict:
    admissions, total = await AdmissionService(db).list_admissions(
        institution_id=current_user.institution_id,
        params=params,
        status=status_filter,
        program_id=program_id,
    )
    return {
        "data": [serialize_admission(a) for a in admissions],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[AdmissionOut], status_code=status.HTTP_201_CREATED
)
async def create_admission(
    payload: AdmissionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("admission:create")),
) -> dict:
    admission = await AdmissionService(db).create_admission(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": serialize_admission(admission)}


@router.get("/{admission_id}", response_model=DataResponse[AdmissionOut])
async def get_admission(
    admission_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("admission:read")),
) -> dict:
    admission = await AdmissionService(db).get_admission(
        admission_id, institution_id=current_user.institution_id
    )
    return {"data": serialize_admission(admission)}


@router.patch("/{admission_id}", response_model=DataResponse[AdmissionOut])
async def update_admission(
    admission_id: uuid.UUID,
    payload: AdmissionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("admission:update")),
) -> dict:
    admission = await AdmissionService(db).update_admission(
        admission_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_admission(admission)}


@router.delete("/{admission_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_admission(
    admission_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("admission:delete")),
) -> Response:
    # Soft-delete reuses the generic repository delete via the service get + repo.
    service = AdmissionService(db)
    admission = await service.get_admission(
        admission_id, institution_id=current_user.institution_id
    )
    await service.admissions.soft_delete(admission, deleted_by=current_user.id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --------------------------------------------------------------------------- #
# Pipeline transitions (all gated by admission:update)
# --------------------------------------------------------------------------- #
@router.post("/{admission_id}/review", response_model=DataResponse[AdmissionOut])
async def review_admission(
    admission_id: uuid.UUID,
    payload: AdmissionDecisionIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("admission:update")),
) -> dict:
    admission = await AdmissionService(db).review_admission(
        admission_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_admission(admission)}


@router.post("/{admission_id}/approve", response_model=DataResponse[AdmissionOut])
async def approve_admission(
    admission_id: uuid.UUID,
    payload: AdmissionDecisionIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("admission:update")),
) -> dict:
    admission = await AdmissionService(db).approve_admission(
        admission_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_admission(admission)}


@router.post("/{admission_id}/reject", response_model=DataResponse[AdmissionOut])
async def reject_admission(
    admission_id: uuid.UUID,
    payload: AdmissionDecisionIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("admission:update")),
) -> dict:
    admission = await AdmissionService(db).reject_admission(
        admission_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_admission(admission)}


@router.post("/{admission_id}/cancel", response_model=DataResponse[AdmissionOut])
async def cancel_admission(
    admission_id: uuid.UUID,
    payload: AdmissionDecisionIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("admission:update")),
) -> dict:
    admission = await AdmissionService(db).cancel_admission(
        admission_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_admission(admission)}


@router.post("/{admission_id}/enroll", response_model=DataResponse[AdmissionOut])
async def enroll_admission(
    admission_id: uuid.UUID,
    payload: AdmissionEnrollIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("admission:update")),
) -> dict:
    admission = await AdmissionService(db).enroll_admission(
        admission_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_admission(admission)}
