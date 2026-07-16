"""Admission request/response schemas + pipeline transition inputs."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.schemas.academics import (
    AdmissionStatus,
    Gender,
    ProgramBrief,
    StudentBrief,
)


class AdmissionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    application_number: str
    first_name: str
    last_name: str
    applicant_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    gender: Optional[Gender] = None
    date_of_birth: Optional[date] = None
    parent_name: Optional[str] = None
    parent_phone: Optional[str] = None
    status: AdmissionStatus
    applied_date: Optional[date] = None
    decision_date: Optional[date] = None
    decision_notes: Optional[str] = None
    program_id: Optional[uuid.UUID] = None
    program: Optional[ProgramBrief] = None
    student_id: Optional[uuid.UUID] = None
    student: Optional[StudentBrief] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class AdmissionCreate(BaseModel):
    application_number: str = Field(..., min_length=1, max_length=40)
    first_name: str = Field(..., min_length=1, max_length=120)
    last_name: str = Field(..., min_length=1, max_length=120)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=50)
    gender: Optional[Gender] = None
    date_of_birth: Optional[date] = None
    parent_name: Optional[str] = Field(None, max_length=240)
    parent_phone: Optional[str] = Field(None, max_length=50)
    applied_date: Optional[date] = None
    program_id: Optional[uuid.UUID] = None


class AdmissionUpdate(BaseModel):
    application_number: Optional[str] = Field(None, min_length=1, max_length=40)
    first_name: Optional[str] = Field(None, min_length=1, max_length=120)
    last_name: Optional[str] = Field(None, min_length=1, max_length=120)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=50)
    gender: Optional[Gender] = None
    date_of_birth: Optional[date] = None
    parent_name: Optional[str] = Field(None, max_length=240)
    parent_phone: Optional[str] = Field(None, max_length=50)
    applied_date: Optional[date] = None
    program_id: Optional[uuid.UUID] = None


class AdmissionDecisionIn(BaseModel):
    """Payload for review/approve/reject transitions."""

    notes: Optional[str] = Field(None, max_length=500)


class AdmissionEnrollIn(BaseModel):
    """Payload to enroll an approved applicant, creating a Student record."""

    admission_number: str = Field(..., min_length=1, max_length=40)
    roll_number: Optional[str] = Field(None, max_length=40)
    program_id: Optional[uuid.UUID] = None
    admission_date: Optional[date] = None
    create_parent: bool = False
