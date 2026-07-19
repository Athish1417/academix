"""Section CRUD routes (permission-gated)."""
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
from app.schemas.section import SectionCreate, SectionOut, SectionUpdate
from app.services.section_service import SectionService

router = APIRouter(prefix="/sections", tags=["sections"])


@router.get("", response_model=PaginatedResponse[SectionOut])
async def list_sections(
    params: PageParams = Depends(),
    program_id: Optional[uuid.UUID] = Query(None),
    academic_year_id: Optional[uuid.UUID] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("section:read")),
) -> dict:
    sections, total = await SectionService(db).list_sections(
        institution_id=current_user.institution_id,
        params=params,
        program_id=program_id,
        academic_year_id=academic_year_id,
        is_active=is_active,
    )
    return {
        "data": [SectionOut.model_validate(s) for s in sections],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[SectionOut], status_code=status.HTTP_201_CREATED
)
async def create_section(
    payload: SectionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("section:create")),
) -> dict:
    section = await SectionService(db).create_section(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": SectionOut.model_validate(section)}


@router.get("/{section_id}", response_model=DataResponse[SectionOut])
async def get_section(
    section_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("section:read")),
) -> dict:
    section = await SectionService(db).get_section(
        section_id, institution_id=current_user.institution_id
    )
    return {"data": SectionOut.model_validate(section)}


@router.patch("/{section_id}", response_model=DataResponse[SectionOut])
async def update_section(
    section_id: uuid.UUID,
    payload: SectionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("section:update")),
) -> dict:
    section = await SectionService(db).update_section(
        section_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": SectionOut.model_validate(section)}


@router.delete("/{section_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_section(
    section_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("section:delete")),
) -> Response:
    await SectionService(db).delete_section(
        section_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
