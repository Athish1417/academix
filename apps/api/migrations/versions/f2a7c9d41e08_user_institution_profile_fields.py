"""User & institution profile fields

Brings the schema up to the current models:

* Institution: official_email, website, logo, status
* User: structured name, official/personal email, employee & student ids,
  demographics (gender/DOB/address), primary role FK, department FK,
  status, email_verified, profile_photo, and the per-institution unique
  constraints on employee_id / student_registration_number.

These columns were introduced with the authentication/user-management work
after the Phase 4 migration; this revision records them for Alembic-managed
environments (dev still bootstraps via create_all in the seeder).

Revision ID: f2a7c9d41e08
Revises: 8ab45c288903
Create Date: 2026-07-23
"""
from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "f2a7c9d41e08"
down_revision: Union[str, None] = "8ab45c288903"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # --- institutions ---------------------------------------------------- #
    with op.batch_alter_table("institutions", schema=None) as batch_op:
        batch_op.add_column(sa.Column("official_email", sa.String(length=255), nullable=True))
        batch_op.add_column(sa.Column("website", sa.String(length=255), nullable=True))
        batch_op.add_column(sa.Column("logo", sa.String(length=500), nullable=True))
        batch_op.add_column(
            sa.Column(
                "status",
                sa.String(length=20),
                server_default=sa.text("'active'"),
                nullable=False,
            )
        )

    # --- users ----------------------------------------------------------- #
    with op.batch_alter_table("users", schema=None) as batch_op:
        batch_op.add_column(sa.Column("first_name", sa.String(length=120), nullable=True))
        batch_op.add_column(sa.Column("last_name", sa.String(length=120), nullable=True))
        batch_op.add_column(sa.Column("official_email", sa.String(length=255), nullable=True))
        batch_op.add_column(sa.Column("personal_email", sa.String(length=255), nullable=True))
        batch_op.add_column(sa.Column("employee_id", sa.String(length=60), nullable=True))
        batch_op.add_column(
            sa.Column("student_registration_number", sa.String(length=60), nullable=True)
        )
        batch_op.add_column(sa.Column("gender", sa.String(length=32), nullable=True))
        batch_op.add_column(sa.Column("date_of_birth", sa.Date(), nullable=True))
        batch_op.add_column(sa.Column("address", sa.String(length=500), nullable=True))
        batch_op.add_column(sa.Column("role_id", sa.Uuid(), nullable=True))
        batch_op.add_column(sa.Column("department_id", sa.Uuid(), nullable=True))
        batch_op.add_column(
            sa.Column(
                "status",
                sa.String(length=20),
                server_default=sa.text("'active'"),
                nullable=False,
            )
        )
        batch_op.add_column(
            sa.Column(
                "email_verified",
                sa.Boolean(),
                server_default=sa.text("0"),
                nullable=False,
            )
        )
        batch_op.add_column(sa.Column("profile_photo", sa.String(length=500), nullable=True))

        batch_op.create_index(batch_op.f("ix_users_role_id"), ["role_id"], unique=False)
        batch_op.create_index(
            batch_op.f("ix_users_department_id"), ["department_id"], unique=False
        )
        batch_op.create_unique_constraint(
            "uq_user_institution_employee_id", ["institution_id", "employee_id"]
        )
        batch_op.create_unique_constraint(
            "uq_user_institution_student_reg_no",
            ["institution_id", "student_registration_number"],
        )
        batch_op.create_foreign_key(
            "fk_users_role_id_roles", "roles", ["role_id"], ["id"], ondelete="SET NULL"
        )
        batch_op.create_foreign_key(
            "fk_users_department_id_departments",
            "departments",
            ["department_id"],
            ["id"],
            ondelete="SET NULL",
        )


def downgrade() -> None:
    with op.batch_alter_table("users", schema=None) as batch_op:
        batch_op.drop_constraint("fk_users_department_id_departments", type_="foreignkey")
        batch_op.drop_constraint("fk_users_role_id_roles", type_="foreignkey")
        batch_op.drop_constraint("uq_user_institution_student_reg_no", type_="unique")
        batch_op.drop_constraint("uq_user_institution_employee_id", type_="unique")
        batch_op.drop_index(batch_op.f("ix_users_department_id"))
        batch_op.drop_index(batch_op.f("ix_users_role_id"))
        batch_op.drop_column("profile_photo")
        batch_op.drop_column("email_verified")
        batch_op.drop_column("status")
        batch_op.drop_column("department_id")
        batch_op.drop_column("role_id")
        batch_op.drop_column("address")
        batch_op.drop_column("date_of_birth")
        batch_op.drop_column("gender")
        batch_op.drop_column("student_registration_number")
        batch_op.drop_column("employee_id")
        batch_op.drop_column("personal_email")
        batch_op.drop_column("official_email")
        batch_op.drop_column("last_name")
        batch_op.drop_column("first_name")

    with op.batch_alter_table("institutions", schema=None) as batch_op:
        batch_op.drop_column("status")
        batch_op.drop_column("logo")
        batch_op.drop_column("website")
        batch_op.drop_column("official_email")
