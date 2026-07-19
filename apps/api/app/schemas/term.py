"""Term request/response schemas."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.operations import AcademicYearBrief


class TermOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    academic_year_id: uuid.UUID
    academic_year: Optional[AcademicYearBrief] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    term_order: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


class TermCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    academic_year_id: uuid.UUID
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    term_order: int = Field(1, ge=1, le=12)


class TermUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=80)
    academic_year_id: Optional[uuid.UUID] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    term_order: Optional[int] = Field(None, ge=1, le=12)
    is_active: Optional[bool] = None
