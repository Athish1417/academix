"""Aggregate all v1 routers under a single api_router."""
from fastapi import APIRouter

from app.api.v1 import (
    academics,
    admissions,
    auth,
    courses,
    departments,
    parents,
    programs,
    roles,
    students,
    subjects,
    teachers,
    users,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(roles.router)

# Phase 2 — Academics
api_router.include_router(departments.router)
api_router.include_router(programs.router)
api_router.include_router(subjects.router)
api_router.include_router(courses.router)
api_router.include_router(teachers.router)
api_router.include_router(parents.router)
api_router.include_router(students.router)
api_router.include_router(admissions.router)
api_router.include_router(academics.router)

__all__ = ["api_router"]
