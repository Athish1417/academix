"""Shared enums and brief DTOs for the Phase 3 academic-operations domain."""
from __future__ import annotations

import uuid
from enum import Enum

from pydantic import BaseModel, ConfigDict


# --------------------------------------------------------------------------- #
# Enums
# --------------------------------------------------------------------------- #
class AttendanceStatus(str, Enum):
    present = "present"
    absent = "absent"
    late = "late"
    excused = "excused"
    half_day = "half_day"


class DayOfWeek(int, Enum):
    monday = 0
    tuesday = 1
    wednesday = 2
    thursday = 3
    friday = 4
    saturday = 5
    sunday = 6


class ExamStatus(str, Enum):
    draft = "draft"
    scheduled = "scheduled"
    ongoing = "ongoing"
    completed = "completed"
    published = "published"


class CalendarEventType(str, Enum):
    holiday = "holiday"
    exam = "exam"
    event = "event"
    activity = "activity"
    meeting = "meeting"


class RoomType(str, Enum):
    classroom = "classroom"
    lab = "lab"
    hall = "hall"
    office = "office"


# --------------------------------------------------------------------------- #
# Brief DTOs
# --------------------------------------------------------------------------- #
class AcademicYearBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    is_current: bool


class TermBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str


class RoomBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str


class SectionBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str


class ExamTypeBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str


class ExamBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str


class GradeScaleBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str


__all__ = [
    "AttendanceStatus",
    "DayOfWeek",
    "ExamStatus",
    "CalendarEventType",
    "RoomType",
    "AcademicYearBrief",
    "TermBrief",
    "RoomBrief",
    "SectionBrief",
    "ExamTypeBrief",
    "ExamBrief",
    "GradeScaleBrief",
]
