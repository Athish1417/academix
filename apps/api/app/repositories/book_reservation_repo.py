"""BookReservation data access."""
from __future__ import annotations

from app.models.book_reservation import BookReservation
from app.repositories.base import BaseRepository


class BookReservationRepository(BaseRepository[BookReservation]):
    model = BookReservation
