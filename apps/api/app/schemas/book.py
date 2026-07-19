"""Book request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.library import AuthorBrief, BookCategoryBrief, PublisherBrief


class BookOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    isbn: Optional[str] = None
    edition: Optional[str] = None
    description: Optional[str] = None
    book_category_id: Optional[uuid.UUID] = None
    book_category: Optional[BookCategoryBrief] = None
    publisher_id: Optional[uuid.UUID] = None
    publisher: Optional[PublisherBrief] = None
    authors: list[AuthorBrief] = Field(default_factory=list)
    is_active: bool
    created_at: datetime
    updated_at: datetime


class BookCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=300)
    isbn: Optional[str] = Field(None, max_length=32)
    edition: Optional[str] = Field(None, max_length=40)
    description: Optional[str] = Field(None, max_length=1000)
    book_category_id: Optional[uuid.UUID] = None
    publisher_id: Optional[uuid.UUID] = None
    author_ids: list[uuid.UUID] = Field(default_factory=list)


class BookUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=300)
    isbn: Optional[str] = Field(None, max_length=32)
    edition: Optional[str] = Field(None, max_length=40)
    description: Optional[str] = Field(None, max_length=1000)
    book_category_id: Optional[uuid.UUID] = None
    publisher_id: Optional[uuid.UUID] = None
    author_ids: Optional[list[uuid.UUID]] = None
    is_active: Optional[bool] = None
