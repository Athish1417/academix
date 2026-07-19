"""Mark request/response schemas (incl. bulk entry) + report-card DTOs."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.academics import StudentBrief


class MarkOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    exam_schedule_id: uuid.UUID
    student_id: uuid.UUID
    student: Optional[StudentBrief] = None
    marks_obtained: Optional[float] = None
    is_absent: bool
    grade: Optional[str] = None
    grade_point: Optional[float] = None
    remarks: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class MarkEntry(BaseModel):
    """One student's marks inside a bulk marks-entry payload."""

    student_id: uuid.UUID
    marks_obtained: Optional[float] = Field(None, ge=0, le=1000)
    is_absent: bool = False
    remarks: Optional[str] = Field(None, max_length=255)


class MarksBulkEntry(BaseModel):
    """Enter/replace marks for all students of one exam schedule."""

    exam_schedule_id: uuid.UUID
    entries: list[MarkEntry] = Field(..., min_length=1)


# --------------------------------------------------------------------------- #
# Report card
# --------------------------------------------------------------------------- #
class ReportSubjectRow(BaseModel):
    subject_id: uuid.UUID
    subject_name: str
    max_marks: float
    pass_marks: float
    marks_obtained: Optional[float] = None
    is_absent: bool
    grade: Optional[str] = None
    grade_point: Optional[float] = None
    passed: bool


class ReportCard(BaseModel):
    exam_id: uuid.UUID
    exam_name: str
    student: StudentBrief
    subjects: list[ReportSubjectRow]
    total_max: float
    total_obtained: float
    percentage: float
    overall_grade: Optional[str] = None
    result: str  # "pass" | "fail" | "incomplete"
