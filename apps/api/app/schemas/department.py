"""Department request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.academics import TeacherBrief


class DepartmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str
    description: Optional[str] = None
    head_teacher_id: Optional[uuid.UUID] = None
    head_teacher: Optional[TeacherBrief] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class DepartmentCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    code: str = Field(..., min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    head_teacher_id: Optional[uuid.UUID] = None


class DepartmentUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=160)
    code: Optional[str] = Field(None, min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    head_teacher_id: Optional[uuid.UUID] = None
    is_active: Optional[bool] = None
