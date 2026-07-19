"""Shared enums and brief DTOs for the Phase 4 library domain."""
from __future__ import annotations

import uuid
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict


class BookCopyStatus(str, Enum):
    available = "available"
    issued = "issued"
    reserved = "reserved"
    lost = "lost"
    damaged = "damaged"


class BookIssueStatus(str, Enum):
    issued = "issued"
    returned = "returned"
    overdue = "overdue"


class ReservationStatus(str, Enum):
    pending = "pending"
    fulfilled = "fulfilled"
    cancelled = "cancelled"
    expired = "expired"


class BookCategoryBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str


class AuthorBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str


class PublisherBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str


class BookBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    isbn: Optional[str] = None


class BookCopyBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    accession_number: str
    status: BookCopyStatus


__all__ = [
    "BookCopyStatus",
    "BookIssueStatus",
    "ReservationStatus",
    "BookCategoryBrief",
    "AuthorBrief",
    "PublisherBrief",
    "BookBrief",
    "BookCopyBrief",
]
