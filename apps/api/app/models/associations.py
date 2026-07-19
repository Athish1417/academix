"""Many-to-many association tables (user_roles, role_permissions, academics)."""
from __future__ import annotations

from sqlalchemy import Column, ForeignKey, String, Table, Uuid

from app.database.base import Base

user_roles = Table(
    "user_roles",
    Base.metadata,
    Column(
        "user_id",
        Uuid,
        ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "role_id",
        Uuid,
        ForeignKey("roles.id", ondelete="CASCADE"),
        primary_key=True,
    ),
)

role_permissions = Table(
    "role_permissions",
    Base.metadata,
    Column(
        "role_id",
        Uuid,
        ForeignKey("roles.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "permission_id",
        Uuid,
        ForeignKey("permissions.id", ondelete="CASCADE"),
        primary_key=True,
    ),
)

# --------------------------------------------------------------------------- #
# Phase 2 — Academics
# --------------------------------------------------------------------------- #
course_teachers = Table(
    "course_teachers",
    Base.metadata,
    Column(
        "course_id",
        Uuid,
        ForeignKey("courses.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "teacher_id",
        Uuid,
        ForeignKey("teachers.id", ondelete="CASCADE"),
        primary_key=True,
    ),
)

student_parents = Table(
    "student_parents",
    Base.metadata,
    Column(
        "student_id",
        Uuid,
        ForeignKey("students.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "parent_id",
        Uuid,
        ForeignKey("parents.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    # Nature of the link: father / mother / guardian / other.
    Column("relationship", String(32), nullable=False, server_default="guardian"),
)

# --------------------------------------------------------------------------- #
# Phase 4 — Library
# --------------------------------------------------------------------------- #
book_authors = Table(
    "book_authors",
    Base.metadata,
    Column(
        "book_id",
        Uuid,
        ForeignKey("books.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "author_id",
        Uuid,
        ForeignKey("authors.id", ondelete="CASCADE"),
        primary_key=True,
    ),
)
