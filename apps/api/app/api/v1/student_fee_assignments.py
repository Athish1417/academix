"""Student fee assignment CRUD routes with computed balances (permission-gated)."""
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
from app.schemas.student_fee_assignment import (
    StudentFeeAssignmentCreate,
    StudentFeeAssignmentOut,
    StudentFeeAssignmentUpdate,
)
from app.services.student_fee_assignment_service import StudentFeeAssignmentService

router = APIRouter(
    prefix="/student-fee-assignments", tags=["student-fee-assignments"]
)


@router.get("", response_model=PaginatedResponse[StudentFeeAssignmentOut])
async def list_student_fee_assignments(
    params: PageParams = Depends(),
    student_id: Optional[uuid.UUID] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    source_module: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("feeassignment:read")),
) -> dict:
    service = StudentFeeAssignmentService(db)
    assignments, total = await service.list_assignments(
        institution_id=current_user.institution_id,
        params=params,
        student_id=student_id,
        status=status_filter,
        source_module=source_module,
    )
    return {
        "data": [await service.build_out(a) for a in assignments],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "",
    response_model=DataResponse[StudentFeeAssignmentOut],
    status_code=status.HTTP_201_CREATED,
)
async def create_student_fee_assignment(
    payload: StudentFeeAssignmentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("feeassignment:create")),
) -> dict:
    service = StudentFeeAssignmentService(db)
    assignment = await service.create_assignment(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": await service.build_out(assignment)}


@router.get(
    "/{assignment_id}", response_model=DataResponse[StudentFeeAssignmentOut]
)
async def get_student_fee_assignment(
    assignment_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("feeassignment:read")),
) -> dict:
    service = StudentFeeAssignmentService(db)
    assignment = await service.get_assignment(
        assignment_id, institution_id=current_user.institution_id
    )
    return {"data": await service.build_out(assignment)}


@router.patch(
    "/{assignment_id}", response_model=DataResponse[StudentFeeAssignmentOut]
)
async def update_student_fee_assignment(
    assignment_id: uuid.UUID,
    payload: StudentFeeAssignmentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("feeassignment:update")),
) -> dict:
    service = StudentFeeAssignmentService(db)
    assignment = await service.update_assignment(
        assignment_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": await service.build_out(assignment)}


@router.delete("/{assignment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_student_fee_assignment(
    assignment_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("feeassignment:delete")),
) -> Response:
    await StudentFeeAssignmentService(db).delete_assignment(
        assignment_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
