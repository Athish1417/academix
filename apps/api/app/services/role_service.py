"""Role management business logic + system-role / assignment guards."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.permission import Permission
from app.models.role import Role
from app.repositories.permission_repo import PermissionRepository
from app.repositories.role_repo import RoleRepository
from app.repositories.user_repo import UserRepository
from app.schemas.role import RoleCreate, RoleUpdate


class RoleService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.roles = RoleRepository(db)
        self.permissions = PermissionRepository(db)
        self.users = UserRepository(db)

    async def _resolve_permissions(
        self, permission_ids: list[uuid.UUID]
    ) -> list[Permission]:
        perms = await self.permissions.get_many(permission_ids)
        if len(perms) != len(set(permission_ids)):
            raise ValidationException(
                "One or more permission_ids are invalid",
                details=[{"field": "permission_ids", "message": "Unknown permission id"}],
            )
        return perms

    async def list_roles(
        self, *, institution_id: uuid.UUID, params: PageParams
    ) -> tuple[list[Role], int, dict[uuid.UUID, int]]:
        rows, total = await self.roles.list_and_count(
            institution_id=institution_id,
            search=params.search,
            search_fields=["name", "label"],
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        roles = list(rows)
        counts = await self.users.user_counts_by_role([r.id for r in roles])
        return roles, total, counts

    async def get_role(self, role_id: uuid.UUID, *, institution_id: uuid.UUID) -> Role:
        role = await self.roles.get(role_id, institution_id=institution_id)
        if role is None:
            raise NotFoundException("Role not found")
        return role

    async def get_user_count(self, role_id: uuid.UUID) -> int:
        return await self.users.count_users_for_role(role_id)

    async def create_role(
        self,
        payload: RoleCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Role:
        existing = await self.roles.get_by_name(
            payload.name, institution_id=institution_id
        )
        if existing is not None:
            raise ConflictException("A role with this name already exists")

        perms = await self._resolve_permissions(payload.permission_ids)
        role = Role(
            name=payload.name,
            label=payload.label,
            description=payload.description,
            is_system=False,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        role.permissions = perms
        await self.roles.add(role)
        return await self.get_role(role.id, institution_id=institution_id)

    async def update_role(
        self,
        role_id: uuid.UUID,
        payload: RoleUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Role:
        role = await self.get_role(role_id, institution_id=institution_id)

        # System role `name` is immutable; label/description/permissions are editable.
        if payload.label is not None:
            role.label = payload.label
        if payload.description is not None:
            role.description = payload.description
        if payload.permission_ids is not None:
            role.permissions = await self._resolve_permissions(payload.permission_ids)

        role.updated_by = actor_id
        await self.db.flush()
        return await self.get_role(role.id, institution_id=institution_id)

    async def delete_role(
        self,
        role_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        role = await self.get_role(role_id, institution_id=institution_id)

        if role.is_system:
            raise ConflictException("System roles cannot be deleted")

        assigned = await self.users.count_users_for_role(role.id)
        if assigned > 0:
            raise ConflictException(
                "Role is assigned to one or more users and cannot be deleted"
            )

        await self.roles.soft_delete(role, deleted_by=actor_id)

    async def list_permissions(self) -> list[Permission]:
        return await self.permissions.list_all()
