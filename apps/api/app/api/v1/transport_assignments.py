"""Transport assignment routes: assign / cancel + list / get / delete."""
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
from app.schemas.transport_assignment import (
    AssignmentCreate,
    CancelIn,
    TransportAssignmentOut,
)
from app.services.transport_assignment_service import TransportAssignmentService

router = APIRouter(prefix="/transport-assignments", tags=["transport-assignments"])


@router.get("", response_model=PaginatedResponse[TransportAssignmentOut])
async def list_transport_assignments(
    params: PageParams = Depends(),
    student_id: Optional[uuid.UUID] = Query(None),
    route_id: Optional[uuid.UUID] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("transportassignment:read")),
) -> dict:
    assignments, total = await TransportAssignmentService(db).list_assignments(
        institution_id=current_user.institution_id,
        params=params,
        student_id=student_id,
        route_id=route_id,
        status=status_filter,
    )
    return {
        "data": [TransportAssignmentOut.model_validate(a) for a in assignments],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "",
    response_model=DataResponse[TransportAssignmentOut],
    status_code=status.HTTP_201_CREATED,
)
async def assign_transport(
    payload: AssignmentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("transportassignment:create")),
) -> dict:
    assignment = await TransportAssignmentService(db).assign(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": TransportAssignmentOut.model_validate(assignment)}


@router.post(
    "/{assignment_id}/cancel",
    response_model=DataResponse[TransportAssignmentOut],
)
async def cancel_transport(
    assignment_id: uuid.UUID,
    payload: CancelIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("transportassignment:update")),
) -> dict:
    assignment = await TransportAssignmentService(db).cancel(
        assignment_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": TransportAssignmentOut.model_validate(assignment)}


@router.get("/{assignment_id}", response_model=DataResponse[TransportAssignmentOut])
async def get_transport_assignment(
    assignment_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("transportassignment:read")),
) -> dict:
    assignment = await TransportAssignmentService(db).get_assignment(
        assignment_id, institution_id=current_user.institution_id
    )
    return {"data": TransportAssignmentOut.model_validate(assignment)}


@router.delete("/{assignment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_transport_assignment(
    assignment_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("transportassignment:delete")),
) -> Response:
    await TransportAssignmentService(db).delete_assignment(
        assignment_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
