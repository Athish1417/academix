"""Program CRUD routes (permission-gated)."""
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
from app.schemas.program import ProgramCreate, ProgramOut, ProgramUpdate
from app.services.program_service import ProgramService
from app.utils.serializers import serialize_program

router = APIRouter(prefix="/programs", tags=["programs"])


@router.get("", response_model=PaginatedResponse[ProgramOut])
async def list_programs(
    params: PageParams = Depends(),
    level: Optional[str] = Query(None),
    department_id: Optional[uuid.UUID] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("program:read")),
) -> dict:
    programs, total = await ProgramService(db).list_programs(
        institution_id=current_user.institution_id,
        params=params,
        level=level,
        department_id=department_id,
        is_active=is_active,
    )
    return {
        "data": [serialize_program(p) for p in programs],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[ProgramOut], status_code=status.HTTP_201_CREATED
)
async def create_program(
    payload: ProgramCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("program:create")),
) -> dict:
    program = await ProgramService(db).create_program(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": serialize_program(program)}


@router.get("/{program_id}", response_model=DataResponse[ProgramOut])
async def get_program(
    program_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("program:read")),
) -> dict:
    program = await ProgramService(db).get_program(
        program_id, institution_id=current_user.institution_id
    )
    return {"data": serialize_program(program)}


@router.patch("/{program_id}", response_model=DataResponse[ProgramOut])
async def update_program(
    program_id: uuid.UUID,
    payload: ProgramUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("program:update")),
) -> dict:
    program = await ProgramService(db).update_program(
        program_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_program(program)}


@router.delete("/{program_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_program(
    program_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("program:delete")),
) -> Response:
    await ProgramService(db).delete_program(
        program_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
