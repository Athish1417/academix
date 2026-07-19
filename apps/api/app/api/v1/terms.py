"""Term CRUD routes (permission-gated)."""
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
from app.schemas.term import TermCreate, TermOut, TermUpdate
from app.services.term_service import TermService

router = APIRouter(prefix="/terms", tags=["terms"])


@router.get("", response_model=PaginatedResponse[TermOut])
async def list_terms(
    params: PageParams = Depends(),
    academic_year_id: Optional[uuid.UUID] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:read")),
) -> dict:
    terms, total = await TermService(db).list_terms(
        institution_id=current_user.institution_id,
        params=params,
        academic_year_id=academic_year_id,
        is_active=is_active,
    )
    return {
        "data": [TermOut.model_validate(t) for t in terms],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[TermOut], status_code=status.HTTP_201_CREATED
)
async def create_term(
    payload: TermCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:create")),
) -> dict:
    term = await TermService(db).create_term(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": TermOut.model_validate(term)}


@router.get("/{term_id}", response_model=DataResponse[TermOut])
async def get_term(
    term_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:read")),
) -> dict:
    term = await TermService(db).get_term(
        term_id, institution_id=current_user.institution_id
    )
    return {"data": TermOut.model_validate(term)}


@router.patch("/{term_id}", response_model=DataResponse[TermOut])
async def update_term(
    term_id: uuid.UUID,
    payload: TermUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:update")),
) -> dict:
    term = await TermService(db).update_term(
        term_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": TermOut.model_validate(term)}


@router.delete("/{term_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_term(
    term_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("calendar:delete")),
) -> Response:
    await TermService(db).delete_term(
        term_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
