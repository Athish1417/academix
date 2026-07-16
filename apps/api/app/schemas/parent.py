"""Parent/Guardian request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.schemas.academics import StudentBrief


class ParentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: Optional[uuid.UUID] = None
    first_name: str
    last_name: str
    full_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    occupation: Optional[str] = None
    address: Optional[str] = None
    students: list[StudentBrief] = Field(default_factory=list)
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ParentCreate(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=120)
    last_name: str = Field(..., min_length=1, max_length=120)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=50)
    occupation: Optional[str] = Field(None, max_length=160)
    address: Optional[str] = Field(None, max_length=500)
    user_id: Optional[uuid.UUID] = None
    student_ids: list[uuid.UUID] = Field(default_factory=list)


class ParentUpdate(BaseModel):
    first_name: Optional[str] = Field(None, min_length=1, max_length=120)
    last_name: Optional[str] = Field(None, min_length=1, max_length=120)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=50)
    occupation: Optional[str] = Field(None, max_length=160)
    address: Optional[str] = Field(None, max_length=500)
    user_id: Optional[uuid.UUID] = None
    student_ids: Optional[list[uuid.UUID]] = None
    is_active: Optional[bool] = None
