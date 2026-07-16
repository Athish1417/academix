"""Import all models so their tables register on Base.metadata."""
from app.models.activity_history import ActivityHistory
from app.models.admission import Admission
from app.models.associations import (
    course_teachers,
    role_permissions,
    student_parents,
    user_roles,
)
from app.models.audit_log import AuditLog
from app.models.course import Course
from app.models.department import Department
from app.models.institution import Institution
from app.models.parent import Parent
from app.models.permission import Permission
from app.models.program import Program
from app.models.refresh_token import RefreshToken
from app.models.role import Role
from app.models.student import Student
from app.models.subject import Subject
from app.models.teacher import Teacher
from app.models.user import User

__all__ = [
    "ActivityHistory",
    "Admission",
    "AuditLog",
    "Course",
    "Department",
    "Institution",
    "Parent",
    "Permission",
    "Program",
    "RefreshToken",
    "Role",
    "Student",
    "Subject",
    "Teacher",
    "User",
    "course_teachers",
    "role_permissions",
    "student_parents",
    "user_roles",
]
