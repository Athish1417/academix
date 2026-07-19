"""Concession CRUD routes (permission-gated)."""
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
from app.schemas.concession import ConcessionCreate, ConcessionOut, ConcessionUpdate
from app.services.concession_service import ConcessionService

router = APIRouter(prefix="/concessions", tags=["concessions"])


@router.get("", response_model=PaginatedResponse[ConcessionOut])
async def list_concessions(
    params: PageParams = Depends(),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("concession:read")),
) -> dict:
    concessions, total = await ConcessionService(db).list_concessions(
        institution_id=current_user.institution_id,
        params=params,
        is_active=is_active,
    )
    return {
        "data": [ConcessionOut.model_validate(c) for c in concessions],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[ConcessionOut], status_code=status.HTTP_201_CREATED
)
async def create_concession(
    payload: ConcessionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("concession:create")),
) -> dict:
    concession = await ConcessionService(db).create_concession(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": ConcessionOut.model_validate(concession)}


@router.get("/{concession_id}", response_model=DataResponse[ConcessionOut])
async def get_concession(
    concession_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("concession:read")),
) -> dict:
    concession = await ConcessionService(db).get_concession(
        concession_id, institution_id=current_user.institution_id
    )
    return {"data": ConcessionOut.model_validate(concession)}


@router.patch("/{concession_id}", response_model=DataResponse[ConcessionOut])
async def update_concession(
    concession_id: uuid.UUID,
    payload: ConcessionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("concession:update")),
) -> dict:
    concession = await ConcessionService(db).update_concession(
        concession_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": ConcessionOut.model_validate(concession)}


@router.delete("/{concession_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_concession(
    concession_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("concession:delete")),
) -> Response:
    await ConcessionService(db).delete_concession(
        concession_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
