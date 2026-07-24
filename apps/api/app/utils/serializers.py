"""Model -> schema serializers that assemble contract-shaped responses."""
from __future__ import annotations

from typing import Optional

from app.models.admission import Admission
from app.models.course import Course
from app.models.department import Department
from app.models.parent import Parent
from app.models.program import Program
from app.models.role import Role
from app.models.student import Student
from app.models.subject import Subject
from app.models.teacher import Teacher
from app.models.user import User
from app.schemas.academics import (
    DepartmentBrief,
    ParentBrief,
    ProgramBrief,
    StudentBrief,
    SubjectBrief,
    TeacherBrief,
)
from app.schemas.operations import SectionBrief
from app.schemas.admission import AdmissionOut
from app.schemas.course import CourseOut
from app.schemas.department import DepartmentOut
from app.schemas.institution import InstitutionBrief
from app.schemas.parent import ParentOut
from app.schemas.program import ProgramOut
from app.schemas.role import RoleOut
from app.schemas.student import StudentOut
from app.schemas.subject import SubjectOut
from app.schemas.teacher import TeacherOut
from app.schemas.user import RoleBrief, UserOut


def serialize_user(user: User) -> UserOut:
    primary = user.primary_role
    return UserOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        first_name=user.first_name,
        last_name=user.last_name,
        official_email=user.official_email,
        personal_email=user.personal_email,
        phone=user.phone,
        employee_id=user.employee_id,
        student_registration_number=user.student_registration_number,
        gender=user.gender,
        date_of_birth=user.date_of_birth,
        address=user.address,
        avatar_url=user.avatar_url or user.profile_photo,
        profile_photo=user.profile_photo or user.avatar_url,
        status=user.status,
        email_verified=user.email_verified,
        is_active=user.is_active,
        is_super_admin=user.is_super_admin,
        role=(
            RoleBrief(id=primary.id, name=primary.name, label=primary.label)
            if primary is not None
            else None
        ),
        roles=[
            RoleBrief(id=r.id, name=r.name, label=r.label) for r in user.roles
        ],
        permissions=user.permission_codes,
        department_id=user.department_id,
        department=(
            DepartmentBrief.model_validate(user.department)
            if user.department is not None
            else None
        ),
        institution=(
            InstitutionBrief.model_validate(user.institution)
            if user.institution is not None
            else None
        ),
        last_login_at=user.last_login_at,
        created_at=user.created_at,
        updated_at=user.updated_at,
    )


def serialize_role(role: Role, *, user_count: int = 0) -> RoleOut:
    return RoleOut(
        id=role.id,
        name=role.name,
        label=role.label,
        description=role.description,
        is_system=role.is_system,
        user_count=user_count,
        permissions=sorted(p.code for p in role.permissions),
        created_at=role.created_at,
        updated_at=role.updated_at,
    )


# --------------------------------------------------------------------------- #
# Phase 2 — Academics
# --------------------------------------------------------------------------- #
def serialize_department(
    department: Department, *, head_teacher: Optional[Teacher] = None
) -> DepartmentOut:
    out = DepartmentOut.model_validate(department)
    out.head_teacher = (
        TeacherBrief.model_validate(head_teacher) if head_teacher is not None else None
    )
    return out


def serialize_program(program: Program) -> ProgramOut:
    out = ProgramOut.model_validate(program)
    out.department = (
        DepartmentBrief.model_validate(program.department)
        if program.department is not None
        else None
    )
    return out


def serialize_subject(subject: Subject) -> SubjectOut:
    out = SubjectOut.model_validate(subject)
    out.department = (
        DepartmentBrief.model_validate(subject.department)
        if subject.department is not None
        else None
    )
    return out


def serialize_course(course: Course) -> CourseOut:
    out = CourseOut.model_validate(course)
    out.program = (
        ProgramBrief.model_validate(course.program)
        if course.program is not None
        else None
    )
    out.subject = (
        SubjectBrief.model_validate(course.subject)
        if course.subject is not None
        else None
    )
    out.teachers = [TeacherBrief.model_validate(t) for t in course.teachers]
    return out


def serialize_teacher(teacher: Teacher) -> TeacherOut:
    out = TeacherOut.model_validate(teacher)
    out.department = (
        DepartmentBrief.model_validate(teacher.department)
        if teacher.department is not None
        else None
    )
    return out


def serialize_parent(parent: Parent) -> ParentOut:
    out = ParentOut.model_validate(parent)
    out.students = [StudentBrief.model_validate(s) for s in parent.students]
    return out


def serialize_student(student: Student) -> StudentOut:
    out = StudentOut.model_validate(student)
    out.program = (
        ProgramBrief.model_validate(student.program)
        if student.program is not None
        else None
    )
    out.section = (
        SectionBrief.model_validate(student.section)
        if student.section is not None
        else None
    )
    out.parents = [ParentBrief.model_validate(p) for p in student.parents]
    return out


def serialize_admission(admission: Admission) -> AdmissionOut:
    out = AdmissionOut.model_validate(admission)
    out.program = (
        ProgramBrief.model_validate(admission.program)
        if admission.program is not None
        else None
    )
    out.student = (
        StudentBrief.model_validate(admission.student)
        if admission.student is not None
        else None
    )
    return out
