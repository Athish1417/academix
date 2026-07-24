"""User management business logic + tenant/RBAC-aware rules."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.core.security import hash_password
from app.models.user import User
from app.repositories.department_repo import DepartmentRepository
from app.repositories.role_repo import RoleRepository
from app.repositories.user_repo import UserRepository
from app.schemas.user import ProfileUpdate, UserCreate, UserUpdate


def _resolve_full_name(
    full_name: Optional[str],
    first_name: Optional[str],
    last_name: Optional[str],
    *,
    fallback: Optional[str] = None,
) -> str:
    """Prefer an explicit full_name, else compose first + last, else fallback."""
    if full_name and full_name.strip():
        return full_name.strip()
    composed = " ".join(p for p in (first_name, last_name) if p and p.strip()).strip()
    if composed:
        return composed
    if fallback and fallback.strip():
        return fallback.strip()
    raise ValidationException(
        "A name is required",
        details=[{"field": "full_name", "message": "Provide full_name or first/last name"}],
    )


class UserService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.users = UserRepository(db)
        self.roles = RoleRepository(db)
        self.departments = DepartmentRepository(db)

    async def _validate_department(
        self, department_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        """Ensure a referenced department exists within the caller's tenant."""
        if department_id is None:
            return
        dept = await self.departments.get(
            department_id, institution_id=institution_id
        )
        if dept is None:
            raise ValidationException(
                "Invalid department_id",
                details=[{"field": "department_id", "message": "Unknown department"}],
            )

    async def list_users(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        role: Optional[str] = None,
        is_active: Optional[bool] = None,
        department_id: Optional[uuid.UUID] = None,
        deleted_only: bool = False,
    ) -> tuple[list[User], int]:
        rows, total = await self.users.list_users(
            institution_id=institution_id,
            search=params.search,
            is_active=is_active,
            role_name=role,
            department_id=department_id,
            deleted_only=deleted_only,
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
        await self._validate_department(
            payload.department_id, institution_id=institution_id
        )

        full_name = _resolve_full_name(
            payload.full_name, payload.first_name, payload.last_name
        )
        status = payload.status.value
        user = User(
            email=payload.email,
            full_name=full_name,
            first_name=payload.first_name,
            last_name=payload.last_name,
            phone=payload.phone,
            official_email=payload.official_email or payload.email,
            personal_email=payload.personal_email,
            employee_id=payload.employee_id,
            student_registration_number=payload.student_registration_number,
            gender=payload.gender.value if payload.gender else None,
            date_of_birth=payload.date_of_birth,
            address=payload.address,
            profile_photo=payload.profile_photo,
            avatar_url=payload.profile_photo,
            hashed_password=hash_password(payload.password),
            status=status,
            # `is_active` mirrors status so existing login/soft-delete guards work.
            is_active=payload.is_active and status == "active",
            is_super_admin=False,
            # Primary role = first assigned role (RBAC still uses the full set).
            role_id=roles[0].id if roles else None,
            department_id=payload.department_id,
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

        if payload.first_name is not None:
            user.first_name = payload.first_name
        if payload.last_name is not None:
            user.last_name = payload.last_name
        if payload.full_name is not None:
            user.full_name = payload.full_name
        elif payload.first_name is not None or payload.last_name is not None:
            user.full_name = _resolve_full_name(
                None, user.first_name, user.last_name, fallback=user.full_name
            )
        if payload.phone is not None:
            user.phone = payload.phone
        if payload.official_email is not None:
            user.official_email = payload.official_email
        if payload.personal_email is not None:
            user.personal_email = payload.personal_email
        if payload.employee_id is not None:
            user.employee_id = payload.employee_id
        if payload.student_registration_number is not None:
            user.student_registration_number = payload.student_registration_number
        if payload.gender is not None:
            user.gender = payload.gender.value
        if payload.date_of_birth is not None:
            user.date_of_birth = payload.date_of_birth
        if payload.address is not None:
            user.address = payload.address
        if payload.department_id is not None:
            await self._validate_department(
                payload.department_id, institution_id=institution_id
            )
            user.department_id = payload.department_id
        if payload.profile_photo is not None:
            user.profile_photo = payload.profile_photo
            user.avatar_url = payload.profile_photo
        if payload.status is not None:
            user.status = payload.status.value
            user.is_active = payload.status.value == "active"
        if payload.is_active is not None:
            user.is_active = payload.is_active
            # Keep status coherent when toggling activation directly.
            if not payload.is_active and user.status == "active":
                user.status = "inactive"
            elif payload.is_active and user.status == "inactive":
                user.status = "active"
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
            user.role_id = roles[0].id if roles else None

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

    # ------------------------------------------------------------------ #
    # Account lifecycle: activate / deactivate / restore
    # ------------------------------------------------------------------ #
    async def set_active(
        self,
        user_id: uuid.UUID,
        active: bool,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> User:
        """Activate or deactivate a user (status <-> is_active kept coherent)."""
        user = await self.get_user(user_id, institution_id=institution_id)
        if not active and user.id == actor_id:
            raise ConflictException("You cannot deactivate your own account")
        user.is_active = active
        user.status = "active" if active else "inactive"
        user.updated_by = actor_id
        await self.db.flush()
        return await self.get_user(user.id, institution_id=institution_id)

    async def restore_user(
        self,
        user_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> User:
        """Reverse a soft delete, reactivating the account."""
        user = await self.users.get(
            user_id, institution_id=institution_id, include_deleted=True
        )
        if user is None:
            raise NotFoundException("User not found")
        if user.deleted_at is None:
            raise ConflictException("User is not deleted")
        user.deleted_at = None
        user.deleted_by = None
        user.is_active = True
        user.status = "active"
        user.updated_by = actor_id
        await self.db.flush()
        return await self.get_user(user.id, institution_id=institution_id)

    # ------------------------------------------------------------------ #
    # Self-service profile
    # ------------------------------------------------------------------ #
    async def update_profile(
        self, user: User, payload: ProfileUpdate, *, actor_id: uuid.UUID
    ) -> User:
        """Update the authenticated user's own personal info (no privilege fields)."""
        if payload.first_name is not None:
            user.first_name = payload.first_name
        if payload.last_name is not None:
            user.last_name = payload.last_name
        if payload.full_name is not None:
            user.full_name = payload.full_name
        elif payload.first_name is not None or payload.last_name is not None:
            user.full_name = _resolve_full_name(
                None, user.first_name, user.last_name, fallback=user.full_name
            )
        if payload.phone is not None:
            user.phone = payload.phone
        if payload.personal_email is not None:
            user.personal_email = payload.personal_email
        if payload.gender is not None:
            user.gender = payload.gender.value
        if payload.date_of_birth is not None:
            user.date_of_birth = payload.date_of_birth
        if payload.address is not None:
            user.address = payload.address
        if payload.profile_photo is not None:
            user.profile_photo = payload.profile_photo
            user.avatar_url = payload.profile_photo
        user.updated_by = actor_id
        await self.db.flush()
        return await self.get_user(user.id, institution_id=user.institution_id)
