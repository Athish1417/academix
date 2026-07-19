"""Attendance request/response schemas (incl. bulk marking)."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.academics import StudentBrief, SubjectBrief
from app.schemas.operations import AttendanceStatus, SectionBrief


class AttendanceRecordOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    student_id: uuid.UUID
    student: Optional[StudentBrief] = None
    section_id: Optional[uuid.UUID] = None
    section: Optional[SectionBrief] = None
    subject_id: Optional[uuid.UUID] = None
    subject: Optional[SubjectBrief] = None
    marked_by_teacher_id: Optional[uuid.UUID] = None
    attendance_date: date
    status: AttendanceStatus
    remarks: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class AttendanceRecordCreate(BaseModel):
    student_id: uuid.UUID
    attendance_date: date
    status: AttendanceStatus = AttendanceStatus.present
    section_id: Optional[uuid.UUID] = None
    subject_id: Optional[uuid.UUID] = None
    marked_by_teacher_id: Optional[uuid.UUID] = None
    remarks: Optional[str] = Field(None, max_length=255)


class AttendanceRecordUpdate(BaseModel):
    status: Optional[AttendanceStatus] = None
    remarks: Optional[str] = Field(None, max_length=255)
    marked_by_teacher_id: Optional[uuid.UUID] = None


class AttendanceEntry(BaseModel):
    """One student's status inside a bulk marking payload."""

    student_id: uuid.UUID
    status: AttendanceStatus = AttendanceStatus.present
    remarks: Optional[str] = Field(None, max_length=255)


class AttendanceBulkMark(BaseModel):
    """Mark a whole section (optionally subject-wise) for a single date."""

    section_id: uuid.UUID
    attendance_date: date
    subject_id: Optional[uuid.UUID] = None
    marked_by_teacher_id: Optional[uuid.UUID] = None
    entries: list[AttendanceEntry] = Field(..., min_length=1)


class AttendanceSummary(BaseModel):
    """Aggregate counts for an attendance query."""

    total: int
    present: int
    absent: int
    late: int
    excused: int
    half_day: int
