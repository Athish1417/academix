"""Shared enums and brief DTOs for the Phase 2 academics domain.

Kept in one module so entity schemas can embed cross-references (e.g. a Course
carries a ProgramBrief) without circular imports between schema files.
"""
from __future__ import annotations

import uuid
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict


# --------------------------------------------------------------------------- #
# Enums (stored as strings on the models, validated here)
# --------------------------------------------------------------------------- #
class Gender(str, Enum):
    male = "male"
    female = "female"
    other = "other"


class ProgramLevel(str, Enum):
    primary = "primary"
    secondary = "secondary"
    senior_secondary = "senior_secondary"
    undergraduate = "undergraduate"
    postgraduate = "postgraduate"


class TeacherStatus(str, Enum):
    active = "active"
    on_leave = "on_leave"
    inactive = "inactive"


class EnrollmentStatus(str, Enum):
    enrolled = "enrolled"
    graduated = "graduated"
    withdrawn = "withdrawn"
    suspended = "suspended"


class ParentRelationship(str, Enum):
    father = "father"
    mother = "mother"
    guardian = "guardian"
    other = "other"


class AdmissionStatus(str, Enum):
    submitted = "submitted"
    under_review = "under_review"
    approved = "approved"
    rejected = "rejected"
    enrolled = "enrolled"
    cancelled = "cancelled"


# --------------------------------------------------------------------------- #
# Brief DTOs (embedded in other resources' responses)
# --------------------------------------------------------------------------- #
class DepartmentBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str


class ProgramBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str


class SubjectBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str


class TeacherBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    employee_code: str
    full_name: str


class StudentBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    admission_number: str
    full_name: str


class ParentBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
