"""Course request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.academics import ProgramBrief, SubjectBrief, TeacherBrief


class CourseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str
    description: Optional[str] = None
    credits: Optional[int] = None
    program_id: uuid.UUID
    program: Optional[ProgramBrief] = None
    subject_id: uuid.UUID
    subject: Optional[SubjectBrief] = None
    teachers: list[TeacherBrief] = Field(default_factory=list)
    is_active: bool
    created_at: datetime
    updated_at: datetime


class CourseCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    code: str = Field(..., min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    credits: Optional[int] = Field(None, ge=0, le=100)
    program_id: uuid.UUID
    subject_id: uuid.UUID
    teacher_ids: list[uuid.UUID] = Field(default_factory=list)


class CourseUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=160)
    code: Optional[str] = Field(None, min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    credits: Optional[int] = Field(None, ge=0, le=100)
    program_id: Optional[uuid.UUID] = None
    subject_id: Optional[uuid.UUID] = None
    teacher_ids: Optional[list[uuid.UUID]] = None
    is_active: Optional[bool] = None
