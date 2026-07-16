"""Subject request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.academics import DepartmentBrief


class SubjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str
    description: Optional[str] = None
    credit_hours: Optional[int] = None
    department_id: Optional[uuid.UUID] = None
    department: Optional[DepartmentBrief] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class SubjectCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    code: str = Field(..., min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    credit_hours: Optional[int] = Field(None, ge=0, le=100)
    department_id: Optional[uuid.UUID] = None


class SubjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=160)
    code: Optional[str] = Field(None, min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    credit_hours: Optional[int] = Field(None, ge=0, le=100)
    department_id: Optional[uuid.UUID] = None
    is_active: Optional[bool] = None
