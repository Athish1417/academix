"""BookReservation request/response schemas."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict

from app.schemas.academics import StudentBrief
from app.schemas.library import BookBrief, ReservationStatus


class BookReservationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    book_id: uuid.UUID
    book: Optional[BookBrief] = None
    student_id: uuid.UUID
    student: Optional[StudentBrief] = None
    reserved_date: Optional[date] = None
    status: ReservationStatus
    is_active: bool
    created_at: datetime
    updated_at: datetime


class BookReservationCreate(BaseModel):
    book_id: uuid.UUID
    student_id: uuid.UUID
    reserved_date: Optional[date] = None
    status: ReservationStatus = ReservationStatus.pending


class BookReservationUpdate(BaseModel):
    book_id: Optional[uuid.UUID] = None
    student_id: Optional[uuid.UUID] = None
    reserved_date: Optional[date] = None
    status: Optional[ReservationStatus] = None
    is_active: Optional[bool] = None
