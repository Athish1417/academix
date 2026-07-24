"""Academic year code + description

Adds the optional `code` and `description` columns to `academic_years`
(Phase 4 Slice 1 — Academic Years module).

Revision ID: c3d9b1740a52
Revises: f2a7c9d41e08
Create Date: 2026-07-24
"""
from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "c3d9b1740a52"
down_revision: Union[str, None] = "f2a7c9d41e08"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("academic_years", schema=None) as batch_op:
        batch_op.add_column(sa.Column("code", sa.String(length=40), nullable=True))
        batch_op.add_column(
            sa.Column("description", sa.String(length=500), nullable=True)
        )


def downgrade() -> None:
    with op.batch_alter_table("academic_years", schema=None) as batch_op:
        batch_op.drop_column("description")
        batch_op.drop_column("code")
