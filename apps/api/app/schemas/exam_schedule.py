"""Exam schedule request/response schemas."""
from __future__ import annotations

import uuid
from datetime import date, datetime, time
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.academics import SubjectBrief
from app.schemas.operations import ExamBrief, RoomBrief, SectionBrief


class ExamScheduleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    exam_id: uuid.UUID
    exam: Optional[ExamBrief] = None
    section_id: uuid.UUID
    section: Optional[SectionBrief] = None
    subject_id: uuid.UUID
    subject: Optional[SubjectBrief] = None
    room_id: Optional[uuid.UUID] = None
    room: Optional[RoomBrief] = None
    exam_date: Optional[date] = None
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    max_marks: float
    pass_marks: float
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ExamScheduleCreate(BaseModel):
    exam_id: uuid.UUID
    section_id: uuid.UUID
    subject_id: uuid.UUID
    room_id: Optional[uuid.UUID] = None
    exam_date: Optional[date] = None
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    max_marks: float = Field(100.0, gt=0, le=1000)
    pass_marks: float = Field(33.0, ge=0, le=1000)


class ExamScheduleUpdate(BaseModel):
    section_id: Optional[uuid.UUID] = None
    subject_id: Optional[uuid.UUID] = None
    room_id: Optional[uuid.UUID] = None
    exam_date: Optional[date] = None
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    max_marks: Optional[float] = Field(None, gt=0, le=1000)
    pass_marks: Optional[float] = Field(None, ge=0, le=1000)
    is_active: Optional[bool] = None
