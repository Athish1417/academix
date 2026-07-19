"""Timetable slot request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime, time
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.schemas.academics import SubjectBrief, TeacherBrief
from app.schemas.operations import DayOfWeek, RoomBrief, SectionBrief


class TimetableSlotOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    section_id: uuid.UUID
    section: Optional[SectionBrief] = None
    subject_id: uuid.UUID
    subject: Optional[SubjectBrief] = None
    teacher_id: Optional[uuid.UUID] = None
    teacher: Optional[TeacherBrief] = None
    room_id: Optional[uuid.UUID] = None
    room: Optional[RoomBrief] = None
    academic_year_id: Optional[uuid.UUID] = None
    day_of_week: DayOfWeek
    start_time: time
    end_time: time
    label: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class TimetableSlotCreate(BaseModel):
    section_id: uuid.UUID
    subject_id: uuid.UUID
    teacher_id: Optional[uuid.UUID] = None
    room_id: Optional[uuid.UUID] = None
    academic_year_id: Optional[uuid.UUID] = None
    day_of_week: DayOfWeek
    start_time: time
    end_time: time
    label: Optional[str] = Field(None, max_length=80)

    @model_validator(mode="after")
    def _check_times(self) -> "TimetableSlotCreate":
        if self.end_time <= self.start_time:
            raise ValueError("end_time must be after start_time")
        return self


class TimetableSlotUpdate(BaseModel):
    section_id: Optional[uuid.UUID] = None
    subject_id: Optional[uuid.UUID] = None
    teacher_id: Optional[uuid.UUID] = None
    room_id: Optional[uuid.UUID] = None
    academic_year_id: Optional[uuid.UUID] = None
    day_of_week: Optional[DayOfWeek] = None
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    label: Optional[str] = Field(None, max_length=80)
    is_active: Optional[bool] = None
