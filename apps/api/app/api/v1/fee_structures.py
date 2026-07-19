"""Fee structure CRUD routes (permission-gated)."""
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
from app.schemas.fee_structure import (
    FeeStructureCreate,
    FeeStructureOut,
    FeeStructureUpdate,
)
from app.services.fee_structure_service import FeeStructureService

router = APIRouter(prefix="/fee-structures", tags=["fee-structures"])


@router.get("", response_model=PaginatedResponse[FeeStructureOut])
async def list_fee_structures(
    params: PageParams = Depends(),
    program_id: Optional[uuid.UUID] = Query(None),
    academic_year_id: Optional[uuid.UUID] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("feestructure:read")),
) -> dict:
    structures, total = await FeeStructureService(db).list_fee_structures(
        institution_id=current_user.institution_id,
        params=params,
        program_id=program_id,
        academic_year_id=academic_year_id,
        is_active=is_active,
    )
    return {
        "data": [FeeStructureService.serialize(s) for s in structures],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[FeeStructureOut], status_code=status.HTTP_201_CREATED
)
async def create_fee_structure(
    payload: FeeStructureCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("feestructure:create")),
) -> dict:
    structure = await FeeStructureService(db).create_fee_structure(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": FeeStructureService.serialize(structure)}


@router.get("/{structure_id}", response_model=DataResponse[FeeStructureOut])
async def get_fee_structure(
    structure_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("feestructure:read")),
) -> dict:
    structure = await FeeStructureService(db).get_fee_structure(
        structure_id, institution_id=current_user.institution_id
    )
    return {"data": FeeStructureService.serialize(structure)}


@router.patch("/{structure_id}", response_model=DataResponse[FeeStructureOut])
async def update_fee_structure(
    structure_id: uuid.UUID,
    payload: FeeStructureUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("feestructure:update")),
) -> dict:
    structure = await FeeStructureService(db).update_fee_structure(
        structure_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": FeeStructureService.serialize(structure)}


@router.delete("/{structure_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_fee_structure(
    structure_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("feestructure:delete")),
) -> Response:
    await FeeStructureService(db).delete_fee_structure(
        structure_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
