"""Student request/response schemas."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.schemas.academics import (
    EnrollmentStatus,
    Gender,
    ParentBrief,
    ProgramBrief,
)
from app.schemas.operations import SectionBrief


class StudentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: Optional[uuid.UUID] = None
    admission_number: str
    roll_number: Optional[str] = None
    first_name: str
    last_name: str
    full_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    gender: Optional[Gender] = None
    date_of_birth: Optional[date] = None
    blood_group: Optional[str] = None
    address: Optional[str] = None
    admission_date: Optional[date] = None
    enrollment_status: EnrollmentStatus
    program_id: Optional[uuid.UUID] = None
    program: Optional[ProgramBrief] = None
    section_id: Optional[uuid.UUID] = None
    section: Optional[SectionBrief] = None
    parents: list[ParentBrief] = Field(default_factory=list)
    is_active: bool
    created_at: datetime
    updated_at: datetime


class StudentCreate(BaseModel):
    admission_number: str = Field(..., min_length=1, max_length=40)
    roll_number: Optional[str] = Field(None, max_length=40)
    first_name: str = Field(..., min_length=1, max_length=120)
    last_name: str = Field(..., min_length=1, max_length=120)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=50)
    gender: Optional[Gender] = None
    date_of_birth: Optional[date] = None
    blood_group: Optional[str] = Field(None, max_length=8)
    address: Optional[str] = Field(None, max_length=500)
    admission_date: Optional[date] = None
    enrollment_status: EnrollmentStatus = EnrollmentStatus.enrolled
    program_id: Optional[uuid.UUID] = None
    section_id: Optional[uuid.UUID] = None
    user_id: Optional[uuid.UUID] = None
    parent_ids: list[uuid.UUID] = Field(default_factory=list)


class StudentUpdate(BaseModel):
    admission_number: Optional[str] = Field(None, min_length=1, max_length=40)
    roll_number: Optional[str] = Field(None, max_length=40)
    first_name: Optional[str] = Field(None, min_length=1, max_length=120)
    last_name: Optional[str] = Field(None, min_length=1, max_length=120)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=50)
    gender: Optional[Gender] = None
    date_of_birth: Optional[date] = None
    blood_group: Optional[str] = Field(None, max_length=8)
    address: Optional[str] = Field(None, max_length=500)
    admission_date: Optional[date] = None
    enrollment_status: Optional[EnrollmentStatus] = None
    program_id: Optional[uuid.UUID] = None
    section_id: Optional[uuid.UUID] = None
    user_id: Optional[uuid.UUID] = None
    parent_ids: Optional[list[uuid.UUID]] = None
    is_active: Optional[bool] = None
