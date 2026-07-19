"""Import all models so their tables register on Base.metadata."""
from app.models.academic_year import AcademicYear
from app.models.activity_history import ActivityHistory
from app.models.admission import Admission
from app.models.associations import (
    course_teachers,
    role_permissions,
    student_parents,
    user_roles,
)
from app.models.attendance_record import AttendanceRecord
from app.models.audit_log import AuditLog
from app.models.calendar_event import CalendarEvent
from app.models.course import Course
from app.models.department import Department
from app.models.exam import Exam
from app.models.exam_schedule import ExamSchedule
from app.models.exam_type import ExamType
from app.models.grade_scale import GradeBand, GradeScale
from app.models.institution import Institution
from app.models.mark import Mark
from app.models.parent import Parent
from app.models.permission import Permission
from app.models.program import Program
from app.models.refresh_token import RefreshToken
from app.models.role import Role
from app.models.room import Room
from app.models.section import Section
from app.models.student import Student
from app.models.subject import Subject
from app.models.teacher import Teacher
from app.models.term import Term
from app.models.timetable_slot import TimetableSlot
from app.models.user import User

__all__ = [
    "AcademicYear",
    "ActivityHistory",
    "Admission",
    "AttendanceRecord",
    "AuditLog",
    "CalendarEvent",
    "Course",
    "Department",
    "Exam",
    "ExamSchedule",
    "ExamType",
    "GradeBand",
    "GradeScale",
    "Institution",
    "Mark",
    "Parent",
    "Permission",
    "Program",
    "RefreshToken",
    "Role",
    "Room",
    "Section",
    "Student",
    "Subject",
    "Teacher",
    "Term",
    "TimetableSlot",
    "User",
    "course_teachers",
    "role_permissions",
    "student_parents",
    "user_roles",
]
