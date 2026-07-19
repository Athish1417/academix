"""Exam request/response schemas."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.academics import ProgramBrief
from app.schemas.operations import (
    AcademicYearBrief,
    ExamStatus,
    ExamTypeBrief,
    GradeScaleBrief,
    TermBrief,
)


class ExamOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str
    description: Optional[str] = None
    exam_type_id: uuid.UUID
    exam_type: Optional[ExamTypeBrief] = None
    academic_year_id: Optional[uuid.UUID] = None
    academic_year: Optional[AcademicYearBrief] = None
    term_id: Optional[uuid.UUID] = None
    term: Optional[TermBrief] = None
    program_id: Optional[uuid.UUID] = None
    program: Optional[ProgramBrief] = None
    grade_scale_id: Optional[uuid.UUID] = None
    grade_scale: Optional[GradeScaleBrief] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: ExamStatus
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ExamCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    code: str = Field(..., min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    exam_type_id: uuid.UUID
    academic_year_id: Optional[uuid.UUID] = None
    term_id: Optional[uuid.UUID] = None
    program_id: Optional[uuid.UUID] = None
    grade_scale_id: Optional[uuid.UUID] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: ExamStatus = ExamStatus.draft


class ExamUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=160)
    code: Optional[str] = Field(None, min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    exam_type_id: Optional[uuid.UUID] = None
    academic_year_id: Optional[uuid.UUID] = None
    term_id: Optional[uuid.UUID] = None
    program_id: Optional[uuid.UUID] = None
    grade_scale_id: Optional[uuid.UUID] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[ExamStatus] = None
    is_active: Optional[bool] = None
