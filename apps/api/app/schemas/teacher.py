"""Teacher request/response schemas."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.schemas.academics import DepartmentBrief, Gender, TeacherStatus


class TeacherOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: Optional[uuid.UUID] = None
    employee_code: str
    first_name: str
    last_name: str
    full_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    gender: Optional[Gender] = None
    date_of_birth: Optional[date] = None
    date_of_joining: Optional[date] = None
    qualification: Optional[str] = None
    designation: Optional[str] = None
    status: TeacherStatus
    address: Optional[str] = None
    department_id: Optional[uuid.UUID] = None
    department: Optional[DepartmentBrief] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class TeacherCreate(BaseModel):
    employee_code: str = Field(..., min_length=1, max_length=40)
    first_name: str = Field(..., min_length=1, max_length=120)
    last_name: str = Field(..., min_length=1, max_length=120)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=50)
    gender: Optional[Gender] = None
    date_of_birth: Optional[date] = None
    date_of_joining: Optional[date] = None
    qualification: Optional[str] = Field(None, max_length=255)
    designation: Optional[str] = Field(None, max_length=120)
    status: TeacherStatus = TeacherStatus.active
    address: Optional[str] = Field(None, max_length=500)
    department_id: Optional[uuid.UUID] = None
    user_id: Optional[uuid.UUID] = None


class TeacherUpdate(BaseModel):
    employee_code: Optional[str] = Field(None, min_length=1, max_length=40)
    first_name: Optional[str] = Field(None, min_length=1, max_length=120)
    last_name: Optional[str] = Field(None, min_length=1, max_length=120)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=50)
    gender: Optional[Gender] = None
    date_of_birth: Optional[date] = None
    date_of_joining: Optional[date] = None
    qualification: Optional[str] = Field(None, max_length=255)
    designation: Optional[str] = Field(None, max_length=120)
    status: Optional[TeacherStatus] = None
    address: Optional[str] = Field(None, max_length=500)
    department_id: Optional[uuid.UUID] = None
    user_id: Optional[uuid.UUID] = None
    is_active: Optional[bool] = None
