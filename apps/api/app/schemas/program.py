"""Program request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.academics import DepartmentBrief, ProgramLevel


class ProgramOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str
    description: Optional[str] = None
    level: ProgramLevel
    duration_years: Optional[int] = None
    department_id: Optional[uuid.UUID] = None
    department: Optional[DepartmentBrief] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ProgramCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    code: str = Field(..., min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    level: ProgramLevel = ProgramLevel.secondary
    duration_years: Optional[int] = Field(None, ge=1, le=12)
    department_id: Optional[uuid.UUID] = None


class ProgramUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=160)
    code: Optional[str] = Field(None, min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    level: Optional[ProgramLevel] = None
    duration_years: Optional[int] = Field(None, ge=1, le=12)
    department_id: Optional[uuid.UUID] = None
    is_active: Optional[bool] = None
