"""User request/response schemas."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.schemas.academics import DepartmentBrief, Gender
from app.schemas.institution import InstitutionBrief


class UserStatus(str, Enum):
    active = "active"
    inactive = "inactive"
    suspended = "suspended"


class RoleBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    label: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: EmailStr
    full_name: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    official_email: Optional[str] = None
    personal_email: Optional[str] = None
    phone: Optional[str] = None
    employee_id: Optional[str] = None
    student_registration_number: Optional[str] = None
    gender: Optional[Gender] = None
    date_of_birth: Optional[date] = None
    address: Optional[str] = None
    # `avatar_url` retained for the existing frontend; `profile_photo` is canonical.
    avatar_url: Optional[str] = None
    profile_photo: Optional[str] = None
    status: UserStatus = UserStatus.active
    email_verified: bool = False
    is_active: bool
    is_super_admin: bool
    # Primary role (single) plus the full set used for RBAC.
    role: Optional[RoleBrief] = None
    roles: list[RoleBrief] = Field(default_factory=list)
    permissions: list[str] = Field(default_factory=list)
    department_id: Optional[uuid.UUID] = None
    department: Optional[DepartmentBrief] = None
    institution: Optional[InstitutionBrief] = None
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class UserCreate(BaseModel):
    email: EmailStr
    full_name: Optional[str] = Field(None, min_length=1, max_length=255)
    first_name: Optional[str] = Field(None, max_length=120)
    last_name: Optional[str] = Field(None, max_length=120)
    password: str = Field(..., min_length=8, max_length=128)
    phone: Optional[str] = Field(None, max_length=50)
    official_email: Optional[EmailStr] = None
    personal_email: Optional[EmailStr] = None
    employee_id: Optional[str] = Field(None, max_length=60)
    student_registration_number: Optional[str] = Field(None, max_length=60)
    gender: Optional[Gender] = None
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=500)
    profile_photo: Optional[str] = Field(None, max_length=500)
    status: UserStatus = UserStatus.active
    role_ids: list[uuid.UUID] = Field(default_factory=list)
    department_id: Optional[uuid.UUID] = None
    is_active: bool = True


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=1, max_length=255)
    first_name: Optional[str] = Field(None, max_length=120)
    last_name: Optional[str] = Field(None, max_length=120)
    phone: Optional[str] = Field(None, max_length=50)
    official_email: Optional[EmailStr] = None
    personal_email: Optional[EmailStr] = None
    employee_id: Optional[str] = Field(None, max_length=60)
    student_registration_number: Optional[str] = Field(None, max_length=60)
    gender: Optional[Gender] = None
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=500)
    profile_photo: Optional[str] = Field(None, max_length=500)
    status: Optional[UserStatus] = None
    is_active: Optional[bool] = None
    role_ids: Optional[list[uuid.UUID]] = None
    department_id: Optional[uuid.UUID] = None


class ProfileUpdate(BaseModel):
    """Self-service profile edit — personal info only.

    Deliberately excludes email, role, status, department and institution so a
    user can never escalate their own access via `PATCH /profile`.
    """

    first_name: Optional[str] = Field(None, max_length=120)
    last_name: Optional[str] = Field(None, max_length=120)
    full_name: Optional[str] = Field(None, min_length=1, max_length=255)
    phone: Optional[str] = Field(None, max_length=50)
    personal_email: Optional[EmailStr] = None
    gender: Optional[Gender] = None
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=500)
    profile_photo: Optional[str] = Field(None, max_length=500)


class ResetPasswordIn(BaseModel):
    new_password: str = Field(..., min_length=8, max_length=128)
