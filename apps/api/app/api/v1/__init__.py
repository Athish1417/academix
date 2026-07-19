"""Aggregate all v1 routers under a single api_router."""
from fastapi import APIRouter

from app.api.v1 import (
    academic_years,
    academics,
    admissions,
    attendance,
    auth,
    calendar_events,
    courses,
    departments,
    exam_schedules,
    exam_types,
    exams,
    grade_scales,
    marks,
    parents,
    programs,
    roles,
    rooms,
    sections,
    students,
    subjects,
    teachers,
    terms,
    timetable,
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

# Phase 3 — Academic Operations
api_router.include_router(academic_years.router)
api_router.include_router(terms.router)
api_router.include_router(calendar_events.router)
api_router.include_router(rooms.router)
api_router.include_router(sections.router)
api_router.include_router(timetable.router)
api_router.include_router(attendance.router)
api_router.include_router(exam_types.router)
api_router.include_router(grade_scales.router)
api_router.include_router(exams.router)
api_router.include_router(exam_schedules.router)
api_router.include_router(marks.router)

__all__ = ["api_router"]
