"""BookReservation CRUD routes (gated by the `bookissue` resource)."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.book_reservation import (
    BookReservationCreate,
    BookReservationOut,
    BookReservationUpdate,
)
from app.schemas.common import DataResponse, PaginatedResponse
from app.services.book_reservation_service import BookReservationService

router = APIRouter(prefix="/book-reservations", tags=["book-reservations"])


@router.get("", response_model=PaginatedResponse[BookReservationOut])
async def list_book_reservations(
    params: PageParams = Depends(),
    book_id: Optional[uuid.UUID] = Query(None),
    student_id: Optional[uuid.UUID] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("bookissue:read")),
) -> dict:
    reservations, total = await BookReservationService(db).list_reservations(
        institution_id=current_user.institution_id,
        params=params,
        book_id=book_id,
        student_id=student_id,
        status=status_filter,
        is_active=is_active,
    )
    return {
        "data": [BookReservationOut.model_validate(r) for r in reservations],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "",
    response_model=DataResponse[BookReservationOut],
    status_code=status.HTTP_201_CREATED,
)
async def create_book_reservation(
    payload: BookReservationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("bookissue:create")),
) -> dict:
    reservation = await BookReservationService(db).create_reservation(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": BookReservationOut.model_validate(reservation)}


@router.get("/{reservation_id}", response_model=DataResponse[BookReservationOut])
async def get_book_reservation(
    reservation_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("bookissue:read")),
) -> dict:
    reservation = await BookReservationService(db).get_reservation(
        reservation_id, institution_id=current_user.institution_id
    )
    return {"data": BookReservationOut.model_validate(reservation)}


@router.patch("/{reservation_id}", response_model=DataResponse[BookReservationOut])
async def update_book_reservation(
    reservation_id: uuid.UUID,
    payload: BookReservationUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("bookissue:update")),
) -> dict:
    reservation = await BookReservationService(db).update_reservation(
        reservation_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": BookReservationOut.model_validate(reservation)}


@router.delete("/{reservation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_book_reservation(
    reservation_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("bookissue:delete")),
) -> Response:
    await BookReservationService(db).delete_reservation(
        reservation_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
