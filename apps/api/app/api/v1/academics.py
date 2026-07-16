"""Academics meta/enums bootstrap route (client dropdown values)."""
from __future__ import annotations

from fastapi import APIRouter, Depends

from app.auth.deps import get_current_active_user
from app.models.user import User
from app.schemas.academics import (
    AdmissionStatus,
    EnrollmentStatus,
    Gender,
    ParentRelationship,
    ProgramLevel,
    TeacherStatus,
)

router = APIRouter(tags=["academics"])


def _values(enum_cls: type) -> list[str]:
    return [member.value for member in enum_cls]


@router.get("/academics/meta/enums")
async def academics_enums(
    current_user: User = Depends(get_current_active_user),
) -> dict:
    return {
        "data": {
            "genders": _values(Gender),
            "program_levels": _values(ProgramLevel),
            "teacher_statuses": _values(TeacherStatus),
            "enrollment_statuses": _values(EnrollmentStatus),
            "parent_relationships": _values(ParentRelationship),
            "admission_statuses": _values(AdmissionStatus),
        }
    }
