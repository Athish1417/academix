"""User management business logic + tenant/RBAC-aware rules."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.core.security import hash_password
from app.models.user import User
from app.repositories.role_repo import RoleRepository
from app.repositories.user_repo import UserRepository
from app.schemas.user import UserCreate, UserUpdate


class UserService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.users = UserRepository(db)
        self.roles = RoleRepository(db)

    async def list_users(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        role: Optional[str] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[User], int]:
        rows, total = await self.users.list_users(
            institution_id=institution_id,
            search=params.search,
            is_active=is_active,
            role_name=role,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_user(self, user_id: uuid.UUID, *, institution_id: uuid.UUID) -> User:
        user = await self.users.get(user_id, institution_id=institution_id)
        if user is None:
            raise NotFoundException("User not found")
        return user

    async def create_user(
        self,
        payload: UserCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> User:
        existing = await self.users.get_by_email(
            payload.email, institution_id=institution_id
        )
        if existing is not None:
            raise ConflictException("A user with this email already exists")

        roles = await self.roles.get_many(
            payload.role_ids, institution_id=institution_id
        )
        if len(roles) != len(set(payload.role_ids)):
            raise ValidationException(
                "One or more role_ids are invalid",
                details=[{"field": "role_ids", "message": "Unknown role id"}],
            )

        user = User(
            email=payload.email,
            full_name=payload.full_name,
            phone=payload.phone,
            hashed_password=hash_password(payload.password),
            is_active=payload.is_active,
            is_super_admin=False,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        user.roles = roles
        await self.users.add(user)
        return await self.get_user(user.id, institution_id=institution_id)

    async def update_user(
        self,
        user_id: uuid.UUID,
        payload: UserUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> User:
        user = await self.get_user(user_id, institution_id=institution_id)

        if payload.full_name is not None:
            user.full_name = payload.full_name
        if payload.phone is not None:
            user.phone = payload.phone
        if payload.is_active is not None:
            user.is_active = payload.is_active
        if payload.role_ids is not None:
            roles = await self.roles.get_many(
                payload.role_ids, institution_id=institution_id
            )
            if len(roles) != len(set(payload.role_ids)):
                raise ValidationException(
                    "One or more role_ids are invalid",
                    details=[{"field": "role_ids", "message": "Unknown role id"}],
                )
            user.roles = roles

        user.updated_by = actor_id
        await self.db.flush()
        return await self.get_user(user.id, institution_id=institution_id)

    async def reset_password(
        self,
        user_id: uuid.UUID,
        new_password: str,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        user = await self.get_user(user_id, institution_id=institution_id)
        user.hashed_password = hash_password(new_password)
        user.updated_by = actor_id
        await self.db.flush()

    async def delete_user(
        self,
        user_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        user = await self.get_user(user_id, institution_id=institution_id)

        if user.id == actor_id:
            raise ConflictException("You cannot delete your own account")

        if user.is_super_admin:
            remaining = await self.users.count_super_admins(
                institution_id=institution_id
            )
            if remaining <= 1:
                raise ConflictException("Cannot delete the last super admin")

        await self.users.soft_delete(user, deleted_by=actor_id)
