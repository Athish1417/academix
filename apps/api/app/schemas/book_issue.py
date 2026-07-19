"""BookIssue circulation schemas + library dashboard DTO."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.academics import StudentBrief
from app.schemas.library import BookCopyBrief, BookIssueStatus


class BookIssueOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    book_copy_id: uuid.UUID
    book_copy: Optional[BookCopyBrief] = None
    student_id: uuid.UUID
    student: Optional[StudentBrief] = None
    issue_date: Optional[date] = None
    due_date: Optional[date] = None
    return_date: Optional[date] = None
    status: BookIssueStatus
    fine_amount: float
    fine_per_day: float
    is_active: bool
    created_at: datetime
    updated_at: datetime


class BookIssueCreate(BaseModel):
    book_id: Optional[uuid.UUID] = None
    book_copy_id: Optional[uuid.UUID] = None
    student_id: uuid.UUID
    due_date: date
    fine_per_day: float = Field(0.0, ge=0)


class BookReturnIn(BaseModel):
    return_date: Optional[date] = None


class LibraryDashboard(BaseModel):
    total_books: int
    total_copies: int
    available: int
    issued: int
    overdue: int
    reservations: int
