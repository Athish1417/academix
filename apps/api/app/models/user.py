"""User model.

A login account belonging to exactly one Institution (`institution_id`, via
`TenantMixin`, is NOT NULL — no user can exist without an institution).

The model carries production-ready identity fields for real institutions
(separate first/last name, official vs personal email, employee /
registration numbers, account status, verification + login telemetry) while
keeping the fields the existing login flow and frontend already rely on
(`email`, `full_name`, `avatar_url`, `is_super_admin`, `last_login_at`).
"""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, String, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import (
    AuditMixin,
    Base,
    SoftDeleteMixin,
    TenantMixin,
    TimestampMixin,
    UUIDMixin,
)
from app.models.associations import user_roles

if TYPE_CHECKING:
    from app.models.department import Department
    from app.models.institution import Institution
    from app.models.role import Role

# Account lifecycle status. Kept in sync with `is_active` (Active <-> True) so
# the existing "inactive account" login guard keeps working unchanged.
USER_STATUSES = ("active", "inactive", "suspended")


class User(Base, UUIDMixin, TimestampMixin, SoftDeleteMixin, AuditMixin, TenantMixin):
    __tablename__ = "users"
    __table_args__ = (
        UniqueConstraint("institution_id", "email", name="uq_user_institution_email"),
        UniqueConstraint(
            "institution_id", "employee_id", name="uq_user_institution_employee_id"
        ),
        UniqueConstraint(
            "institution_id",
            "student_registration_number",
            name="uq_user_institution_student_reg_no",
        ),
    )

    # --- Identity / login ------------------------------------------------- #
    email: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    first_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    last_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)

    # --- Contact ---------------------------------------------------------- #
    # `official_email` is the institution-issued address; `email` remains the
    # login credential (defaults to the same value on creation).
    official_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    personal_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(50), nullable=True)

    # --- Role-specific identifiers ---------------------------------------- #
    employee_id: Mapped[str | None] = mapped_column(String(60), nullable=True)
    student_registration_number: Mapped[str | None] = mapped_column(
        String(60), nullable=True
    )

    # --- Demographics ----------------------------------------------------- #
    gender: Mapped[str | None] = mapped_column(String(32), nullable=True)
    date_of_birth: Mapped[date | None] = mapped_column(Date, nullable=True)
    address: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # --- Primary role (RBAC still uses the many-to-many `roles`) ----------- #
    role_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("roles.id", ondelete="SET NULL"), nullable=True, index=True
    )
    # Optional home department (teachers/HODs/staff).
    department_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("departments.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # --- Status / verification / telemetry -------------------------------- #
    # active / inactive / suspended
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="active")
    email_verified: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False
    )
    is_super_admin: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    last_login_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # --- Profile media ---------------------------------------------------- #
    # `profile_photo` is the canonical field; `avatar_url` is kept for the
    # existing frontend and mirrors it.
    profile_photo: Mapped[str | None] = mapped_column(String(500), nullable=True)
    avatar_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # --- Relationships ---------------------------------------------------- #
    institution: Mapped["Institution"] = relationship(
        "Institution",
        lazy="selectin",
    )
    primary_role: Mapped["Role | None"] = relationship(
        "Role",
        foreign_keys=[role_id],
        lazy="selectin",
    )
    department: Mapped["Department | None"] = relationship(
        "Department",
        foreign_keys=[department_id],
        lazy="selectin",
    )
    roles: Mapped[list["Role"]] = relationship(
        "Role",
        secondary=user_roles,
        lazy="selectin",
    )

    @property
    def permission_codes(self) -> list[str]:
        """Union of all permission codes granted through the user's roles."""
        codes: set[str] = set()
        for role in self.roles:
            for perm in role.permissions:
                codes.add(perm.code)
        return sorted(codes)

    def has_permission(self, code: str) -> bool:
        if self.is_super_admin:
            return True
        return code in self.permission_codes

    def __repr__(self) -> str:  # pragma: no cover
        return f"<User {self.email!r}>"
