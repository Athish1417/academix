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
from app.schemas.operations import (
    AttendanceStatus,
    CalendarEventType,
    DayOfWeek,
    ExamStatus,
    RoomType,
)
from app.schemas.facilities import (
    BedStatus,
    DriverStatus,
    HostelAllocationStatus,
    HostelGender,
    TransportAssignmentStatus,
    VehicleStatus,
)
from app.schemas.finance import (
    ConcessionType,
    FeeAssignmentStatus,
    FeeCategoryType,
    InstallmentStatus,
    PaymentMethod,
    PaymentStatus,
)
from app.schemas.inventory import (
    AssetAllocationStatus,
    AssetStatus,
    MaintenanceStatus,
)
from app.schemas.library import (
    BookCopyStatus,
    BookIssueStatus,
    ReservationStatus,
)

router = APIRouter(tags=["academics"])


def _values(enum_cls: type) -> list:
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


@router.get("/operations/meta/enums")
async def operations_enums(
    current_user: User = Depends(get_current_active_user),
) -> dict:
    return {
        "data": {
            "attendance_statuses": _values(AttendanceStatus),
            "days_of_week": _values(DayOfWeek),
            "exam_statuses": _values(ExamStatus),
            "calendar_event_types": _values(CalendarEventType),
            "room_types": _values(RoomType),
        }
    }


@router.get("/finance/meta/enums")
async def finance_enums(
    current_user: User = Depends(get_current_active_user),
) -> dict:
    return {
        "data": {
            "fee_category_types": _values(FeeCategoryType),
            "concession_types": _values(ConcessionType),
            "fee_assignment_statuses": _values(FeeAssignmentStatus),
            "installment_statuses": _values(InstallmentStatus),
            "payment_methods": _values(PaymentMethod),
            "payment_statuses": _values(PaymentStatus),
        }
    }


@router.get("/library/meta/enums")
async def library_enums(
    current_user: User = Depends(get_current_active_user),
) -> dict:
    return {
        "data": {
            "book_copy_statuses": _values(BookCopyStatus),
            "book_issue_statuses": _values(BookIssueStatus),
            "reservation_statuses": _values(ReservationStatus),
        }
    }


@router.get("/facilities/meta/enums")
async def facilities_enums(
    current_user: User = Depends(get_current_active_user),
) -> dict:
    return {
        "data": {
            "hostel_genders": _values(HostelGender),
            "bed_statuses": _values(BedStatus),
            "hostel_allocation_statuses": _values(HostelAllocationStatus),
            "vehicle_statuses": _values(VehicleStatus),
            "driver_statuses": _values(DriverStatus),
            "transport_assignment_statuses": _values(TransportAssignmentStatus),
        }
    }


@router.get("/inventory/meta/enums")
async def inventory_enums(
    current_user: User = Depends(get_current_active_user),
) -> dict:
    return {
        "data": {
            "asset_statuses": _values(AssetStatus),
            "asset_allocation_statuses": _values(AssetAllocationStatus),
            "maintenance_statuses": _values(MaintenanceStatus),
        }
    }
