"""User data access."""
from __future__ import annotations

import uuid
from typing import Optional, Sequence

from sqlalchemy import func, or_, select, update

from app.models.associations import user_roles
from app.models.role import Role
from app.models.user import User
from app.repositories.base import BaseRepository


class UserRepository(BaseRepository[User]):
    model = User

    async def list_users(
        self,
        *,
        institution_id: uuid.UUID,
        search: Optional[str] = None,
        is_active: Optional[bool] = None,
        role_name: Optional[str] = None,
        department_id: Optional[uuid.UUID] = None,
        deleted_only: bool = False,
        sort: Optional[str] = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[Sequence[User], int]:
        stmt = select(User).where(User.institution_id == institution_id)
        # `deleted_only` surfaces soft-deleted accounts (for restore); the
        # default keeps the existing behaviour of hiding them.
        if deleted_only:
            stmt = stmt.where(User.deleted_at.is_not(None))
        else:
            stmt = stmt.where(User.deleted_at.is_(None))
        if department_id is not None:
            stmt = stmt.where(User.department_id == department_id)
        if is_active is not None:
            stmt = stmt.where(User.is_active.is_(is_active))
        if search:
            pattern = f"%{search.lower()}%"
            stmt = stmt.where(
                or_(
                    func.lower(User.full_name).like(pattern),
                    func.lower(User.email).like(pattern),
                )
            )
        if role_name:
            stmt = (
                stmt.join(user_roles, user_roles.c.user_id == User.id)
                .join(Role, Role.id == user_roles.c.role_id)
                .where(Role.name == role_name)
            )

        count_stmt = select(func.count()).select_from(
            stmt.order_by(None).distinct(User.id).subquery()
        )
        total = int((await self.db.execute(count_stmt)).scalar_one())

        stmt = self._apply_sort(stmt.distinct(), sort).offset(offset).limit(limit)
        rows = (await self.db.execute(stmt)).scalars().unique().all()
        return rows, total

    async def get_by_email(
        self, email: str, *, institution_id: Optional[uuid.UUID] = None
    ) -> Optional[User]:
        stmt = select(User).where(
            func.lower(User.email) == email.lower(),
            User.deleted_at.is_(None),
        )
        if institution_id is not None:
            stmt = stmt.where(User.institution_id == institution_id)
        return (await self.db.execute(stmt)).scalars().first()

    async def get_by_email_global(self, email: str) -> Optional[User]:
        """Look up an active user by email across all tenants (used for login)."""
        stmt = select(User).where(
            func.lower(User.email) == email.lower(),
            User.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()

    async def count_super_admins(self, *, institution_id: uuid.UUID) -> int:
        stmt = select(func.count()).select_from(User).where(
            User.institution_id == institution_id,
            User.is_super_admin.is_(True),
            User.deleted_at.is_(None),
        )
        return int((await self.db.execute(stmt)).scalar_one())

    async def count_in_department(
        self,
        department_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        active_only: bool = False,
    ) -> int:
        """Count (optionally only active) non-deleted users in a department."""
        stmt = select(func.count()).select_from(User).where(
            User.institution_id == institution_id,
            User.department_id == department_id,
            User.deleted_at.is_(None),
        )
        if active_only:
            stmt = stmt.where(User.is_active.is_(True))
        return int((await self.db.execute(stmt)).scalar_one())

    async def clear_department(
        self, department_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        """Unlink every user from a department (used when force-deleting it)."""
        await self.db.execute(
            update(User)
            .where(
                User.institution_id == institution_id,
                User.department_id == department_id,
            )
            .values(department_id=None)
        )
        await self.db.flush()

    async def count_users_for_role(self, role_id: uuid.UUID) -> int:
        stmt = (
            select(func.count())
            .select_from(user_roles)
            .join(User, User.id == user_roles.c.user_id)
            .where(user_roles.c.role_id == role_id, User.deleted_at.is_(None))
        )
        return int((await self.db.execute(stmt)).scalar_one())

    async def user_counts_by_role(
        self, role_ids: Sequence[uuid.UUID]
    ) -> dict[uuid.UUID, int]:
        if not role_ids:
            return {}
        stmt = (
            select(user_roles.c.role_id, func.count(user_roles.c.user_id))
            .join(User, User.id == user_roles.c.user_id)
            .where(user_roles.c.role_id.in_(role_ids), User.deleted_at.is_(None))
            .group_by(user_roles.c.role_id)
        )
        rows = (await self.db.execute(stmt)).all()
        return {row[0]: int(row[1]) for row in rows}
