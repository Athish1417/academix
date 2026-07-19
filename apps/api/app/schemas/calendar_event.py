"""Calendar event request/response schemas."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.operations import AcademicYearBrief, CalendarEventType


class CalendarEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    description: Optional[str] = None
    event_type: CalendarEventType
    start_date: date
    end_date: Optional[date] = None
    is_holiday: bool
    academic_year_id: Optional[uuid.UUID] = None
    academic_year: Optional[AcademicYearBrief] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class CalendarEventCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=500)
    event_type: CalendarEventType = CalendarEventType.event
    start_date: date
    end_date: Optional[date] = None
    is_holiday: bool = False
    academic_year_id: Optional[uuid.UUID] = None


class CalendarEventUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=500)
    event_type: Optional[CalendarEventType] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    is_holiday: Optional[bool] = None
    academic_year_id: Optional[uuid.UUID] = None
    is_active: Optional[bool] = None
