"""Section request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.academics import ProgramBrief, TeacherBrief
from app.schemas.operations import AcademicYearBrief, RoomBrief


class SectionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str
    capacity: Optional[int] = None
    program_id: uuid.UUID
    program: Optional[ProgramBrief] = None
    academic_year_id: Optional[uuid.UUID] = None
    academic_year: Optional[AcademicYearBrief] = None
    class_teacher_id: Optional[uuid.UUID] = None
    class_teacher: Optional[TeacherBrief] = None
    room_id: Optional[uuid.UUID] = None
    room: Optional[RoomBrief] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class SectionCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    code: str = Field(..., min_length=1, max_length=40)
    capacity: Optional[int] = Field(None, ge=0, le=100000)
    program_id: uuid.UUID
    academic_year_id: Optional[uuid.UUID] = None
    class_teacher_id: Optional[uuid.UUID] = None
    room_id: Optional[uuid.UUID] = None


class SectionUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=120)
    code: Optional[str] = Field(None, min_length=1, max_length=40)
    capacity: Optional[int] = Field(None, ge=0, le=100000)
    program_id: Optional[uuid.UUID] = None
    academic_year_id: Optional[uuid.UUID] = None
    class_teacher_id: Optional[uuid.UUID] = None
    room_id: Optional[uuid.UUID] = None
    is_active: Optional[bool] = None
