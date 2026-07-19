"""BookReservation business logic: book/student FK rules (CRUD)."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.book_reservation import BookReservation
from app.repositories.book_repo import BookRepository
from app.repositories.book_reservation_repo import BookReservationRepository
from app.repositories.student_repo import StudentRepository
from app.schemas.book_reservation import BookReservationCreate, BookReservationUpdate


class BookReservationService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.reservations = BookReservationRepository(db)
        self.books = BookRepository(db)
        self.students = StudentRepository(db)

    async def list_reservations(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        book_id: Optional[uuid.UUID] = None,
        student_id: Optional[uuid.UUID] = None,
        status: Optional[str] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[BookReservation], int]:
        rows, total = await self.reservations.list_and_count(
            institution_id=institution_id,
            filters={
                "book_id": book_id,
                "student_id": student_id,
                "status": status,
                "is_active": is_active,
            },
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_reservation(
        self, reservation_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> BookReservation:
        reservation = await self.reservations.get(
            reservation_id, institution_id=institution_id
        )
        if reservation is None:
            raise NotFoundException("Book reservation not found")
        return reservation

    async def _require_book(
        self, book_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        if await self.books.get(book_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown book_id",
                details=[{"field": "book_id", "message": "Unknown book id"}],
            )

    async def _require_student(
        self, student_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        if await self.students.get(student_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown student_id",
                details=[{"field": "student_id", "message": "Unknown student id"}],
            )

    async def create_reservation(
        self,
        payload: BookReservationCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> BookReservation:
        await self._require_book(payload.book_id, institution_id=institution_id)
        await self._require_student(payload.student_id, institution_id=institution_id)

        reservation = BookReservation(
            book_id=payload.book_id,
            student_id=payload.student_id,
            reserved_date=payload.reserved_date,
            status=payload.status.value,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.reservations.add(reservation)
        return await self.get_reservation(reservation.id, institution_id=institution_id)

    async def update_reservation(
        self,
        reservation_id: uuid.UUID,
        payload: BookReservationUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> BookReservation:
        reservation = await self.get_reservation(
            reservation_id, institution_id=institution_id
        )

        if payload.book_id is not None:
            await self._require_book(payload.book_id, institution_id=institution_id)
            reservation.book_id = payload.book_id
        if payload.student_id is not None:
            await self._require_student(
                payload.student_id, institution_id=institution_id
            )
            reservation.student_id = payload.student_id
        if payload.reserved_date is not None:
            reservation.reserved_date = payload.reserved_date
        if payload.status is not None:
            reservation.status = payload.status.value
        if payload.is_active is not None:
            reservation.is_active = payload.is_active

        reservation.updated_by = actor_id
        await self.db.flush()
        return await self.get_reservation(reservation.id, institution_id=institution_id)

    async def delete_reservation(
        self,
        reservation_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        reservation = await self.get_reservation(
            reservation_id, institution_id=institution_id
        )
        await self.reservations.soft_delete(reservation, deleted_by=actor_id)
