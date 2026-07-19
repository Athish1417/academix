"""BookCopy request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.library import BookBrief, BookCopyStatus


class BookCopyOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    book_id: uuid.UUID
    book: Optional[BookBrief] = None
    accession_number: str
    status: BookCopyStatus
    shelf: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class BookCopyCreate(BaseModel):
    book_id: uuid.UUID
    accession_number: str = Field(..., min_length=1, max_length=40)
    status: BookCopyStatus = BookCopyStatus.available
    shelf: Optional[str] = Field(None, max_length=60)


class BookCopyUpdate(BaseModel):
    book_id: Optional[uuid.UUID] = None
    accession_number: Optional[str] = Field(None, min_length=1, max_length=40)
    status: Optional[BookCopyStatus] = None
    shelf: Optional[str] = Field(None, max_length=60)
    is_active: Optional[bool] = None
