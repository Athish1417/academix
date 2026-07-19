"""Import all models so their tables register on Base.metadata."""
from app.models.academic_year import AcademicYear
from app.models.activity_history import ActivityHistory
from app.models.admission import Admission
from app.models.asset import Asset
from app.models.asset_allocation import AssetAllocation
from app.models.asset_category import AssetCategory
from app.models.asset_maintenance import AssetMaintenance
from app.models.associations import (
    book_authors,
    course_teachers,
    role_permissions,
    student_parents,
    user_roles,
)
from app.models.attendance_record import AttendanceRecord
from app.models.audit_log import AuditLog
from app.models.author import Author
from app.models.book import Book
from app.models.book_category import BookCategory
from app.models.book_copy import BookCopy
from app.models.book_issue import BookIssue
from app.models.book_reservation import BookReservation
from app.models.calendar_event import CalendarEvent
from app.models.concession import Concession
from app.models.course import Course
from app.models.department import Department
from app.models.driver import Driver
from app.models.exam import Exam
from app.models.exam_schedule import ExamSchedule
from app.models.exam_type import ExamType
from app.models.fee_category import FeeCategory
from app.models.fee_installment import FeeInstallment
from app.models.fee_payment import FeePayment
from app.models.fee_structure import FeeStructure, FeeStructureItem
from app.models.grade_scale import GradeBand, GradeScale
from app.models.hostel_allocation import HostelAllocation
from app.models.hostel_bed import HostelBed
from app.models.hostel_building import HostelBuilding
from app.models.hostel_floor import HostelFloor
from app.models.hostel_room import HostelRoom
from app.models.institution import Institution
from app.models.mark import Mark
from app.models.parent import Parent
from app.models.permission import Permission
from app.models.program import Program
from app.models.publisher import Publisher
from app.models.purchase_record import PurchaseRecord
from app.models.refresh_token import RefreshToken
from app.models.role import Role
from app.models.room import Room
from app.models.route import Route
from app.models.route_stop import RouteStop
from app.models.section import Section
from app.models.student import Student
from app.models.student_fee_assignment import StudentFeeAssignment
from app.models.subject import Subject
from app.models.teacher import Teacher
from app.models.term import Term
from app.models.timetable_slot import TimetableSlot
from app.models.transport_assignment import TransportAssignment
from app.models.user import User
from app.models.vehicle import Vehicle
from app.models.vendor import Vendor

__all__ = [
    "AcademicYear",
    "ActivityHistory",
    "Admission",
    "Asset",
    "AssetAllocation",
    "AssetCategory",
    "AssetMaintenance",
    "AttendanceRecord",
    "AuditLog",
    "Author",
    "Book",
    "BookCategory",
    "BookCopy",
    "BookIssue",
    "BookReservation",
    "CalendarEvent",
    "Concession",
    "Course",
    "Department",
    "Driver",
    "Exam",
    "ExamSchedule",
    "ExamType",
    "FeeCategory",
    "FeeInstallment",
    "FeePayment",
    "FeeStructure",
    "FeeStructureItem",
    "GradeBand",
    "GradeScale",
    "HostelAllocation",
    "HostelBed",
    "HostelBuilding",
    "HostelFloor",
    "HostelRoom",
    "Institution",
    "Mark",
    "Parent",
    "Permission",
    "Program",
    "Publisher",
    "PurchaseRecord",
    "RefreshToken",
    "Role",
    "Room",
    "Route",
    "RouteStop",
    "Section",
    "Student",
    "StudentFeeAssignment",
    "Subject",
    "Teacher",
    "Term",
    "TimetableSlot",
    "TransportAssignment",
    "User",
    "Vehicle",
    "Vendor",
    "book_authors",
    "course_teachers",
    "role_permissions",
    "student_parents",
    "user_roles",
]
