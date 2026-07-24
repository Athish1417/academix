"""Aggregate all v1 routers under a single api_router."""
from fastapi import APIRouter

from app.api.v1 import (
    academic_years,
    academics,
    admissions,
    asset_allocations,
    asset_categories,
    asset_maintenance,
    assets,
    attendance,
    auth,
    authors,
    book_categories,
    book_copies,
    book_reservations,
    books,
    calendar_events,
    concessions,
    courses,
    departments,
    drivers,
    exam_schedules,
    exam_types,
    exams,
    fee_categories,
    fee_payments,
    fee_structures,
    grade_scales,
    hostel_allocations,
    hostel_beds,
    hostel_buildings,
    hostel_floors,
    hostel_rooms,
    inventory,
    library,
    marks,
    parents,
    profile,
    programs,
    publishers,
    purchase_records,
    roles,
    rooms,
    route_stops,
    routes,
    sections,
    student_fee_assignments,
    students,
    subjects,
    teachers,
    terms,
    timetable,
    transport_assignments,
    users,
    vehicles,
    vendors,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(profile.router)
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

# Phase 4 — Administration & Finance
# Fees
api_router.include_router(fee_categories.router)
api_router.include_router(fee_structures.router)
api_router.include_router(concessions.router)
api_router.include_router(student_fee_assignments.router)
api_router.include_router(fee_payments.router)
# Library
api_router.include_router(book_categories.router)
api_router.include_router(authors.router)
api_router.include_router(publishers.router)
api_router.include_router(books.router)
api_router.include_router(book_copies.router)
api_router.include_router(book_reservations.router)
api_router.include_router(library.router)
# Hostel
api_router.include_router(hostel_buildings.router)
api_router.include_router(hostel_floors.router)
api_router.include_router(hostel_rooms.router)
api_router.include_router(hostel_beds.router)
api_router.include_router(hostel_allocations.router)
# Transport
api_router.include_router(vehicles.router)
api_router.include_router(drivers.router)
api_router.include_router(routes.router)
api_router.include_router(route_stops.router)
api_router.include_router(transport_assignments.router)
# Inventory
api_router.include_router(asset_categories.router)
api_router.include_router(vendors.router)
api_router.include_router(assets.router)
api_router.include_router(purchase_records.router)
api_router.include_router(asset_allocations.router)
api_router.include_router(asset_maintenance.router)
api_router.include_router(inventory.router)

__all__ = ["api_router"]
