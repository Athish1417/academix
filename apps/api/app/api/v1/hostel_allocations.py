"""Hostel allocation routes: allocate/vacate + list/get/delete (permission-gated)."""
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
from app.schemas.hostel_allocation import (
    AllocationCreate,
    HostelAllocationOut,
    VacateIn,
)
from app.services.hostel_allocation_service import HostelAllocationService

router = APIRouter(prefix="/hostel-allocations", tags=["hostel-allocations"])


@router.get("", response_model=PaginatedResponse[HostelAllocationOut])
async def list_hostel_allocations(
    params: PageParams = Depends(),
    student_id: Optional[uuid.UUID] = Query(None),
    hostel_bed_id: Optional[uuid.UUID] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelallocation:read")),
) -> dict:
    allocations, total = await HostelAllocationService(db).list_allocations(
        institution_id=current_user.institution_id,
        params=params,
        student_id=student_id,
        hostel_bed_id=hostel_bed_id,
        status=status_filter,
    )
    return {
        "data": [HostelAllocationOut.model_validate(a) for a in allocations],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "",
    response_model=DataResponse[HostelAllocationOut],
    status_code=status.HTTP_201_CREATED,
)
async def allocate_hostel_bed(
    payload: AllocationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelallocation:create")),
) -> dict:
    allocation = await HostelAllocationService(db).allocate(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": HostelAllocationOut.model_validate(allocation)}


@router.post(
    "/{allocation_id}/vacate",
    response_model=DataResponse[HostelAllocationOut],
)
async def vacate_hostel_allocation(
    allocation_id: uuid.UUID,
    payload: VacateIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelallocation:update")),
) -> dict:
    allocation = await HostelAllocationService(db).vacate(
        allocation_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": HostelAllocationOut.model_validate(allocation)}


@router.get("/{allocation_id}", response_model=DataResponse[HostelAllocationOut])
async def get_hostel_allocation(
    allocation_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelallocation:read")),
) -> dict:
    allocation = await HostelAllocationService(db).get_allocation(
        allocation_id, institution_id=current_user.institution_id
    )
    return {"data": HostelAllocationOut.model_validate(allocation)}


@router.delete("/{allocation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_hostel_allocation(
    allocation_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hostelallocation:delete")),
) -> Response:
    await HostelAllocationService(db).delete_allocation(
        allocation_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
