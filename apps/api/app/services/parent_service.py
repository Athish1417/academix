"""Parent/Guardian business logic + student linking."""
from __future__ import annotations

import uuid
from typing import Optional, Sequence

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.parent import Parent
from app.repositories.parent_repo import ParentRepository
from app.repositories.student_repo import StudentRepository
from app.repositories.user_repo import UserRepository
from app.schemas.parent import ParentCreate, ParentUpdate

_SEARCH_FIELDS = ("first_name", "last_name", "email", "phone")


class ParentService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.parents = ParentRepository(db)
        self.students = StudentRepository(db)
        self.users = UserRepository(db)

    async def list_parents(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Parent], int]:
        rows, total = await self.parents.list_and_count(
            institution_id=institution_id,
            filters={"is_active": is_active},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_parent(
        self, parent_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Parent:
        parent = await self.parents.get(parent_id, institution_id=institution_id)
        if parent is None:
            raise NotFoundException("Parent not found")
        return parent

    async def _validate_user(
        self, user_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if user_id is None:
            return
        if await self.users.get(user_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown user_id",
                details=[{"field": "user_id", "message": "Unknown user id"}],
            )

    async def _validate_students(
        self, student_ids: Sequence[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        for student_id in student_ids:
            if await self.students.get(student_id, institution_id=institution_id) is None:
                raise ValidationException(
                    "One or more student_ids are invalid",
                    details=[{"field": "student_ids", "message": "Unknown student id"}],
                )

    async def create_parent(
        self,
        payload: ParentCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Parent:
        await self._validate_user(payload.user_id, institution_id=institution_id)
        await self._validate_students(
            payload.student_ids, institution_id=institution_id
        )

        parent = Parent(
            first_name=payload.first_name,
            last_name=payload.last_name,
            email=payload.email,
            phone=payload.phone,
            occupation=payload.occupation,
            address=payload.address,
            user_id=payload.user_id,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.parents.add(parent)
        if payload.student_ids:
            await self.parents.set_students(parent.id, payload.student_ids)
            self.db.expire(parent, ["students"])
        return await self.get_parent(parent.id, institution_id=institution_id)

    async def update_parent(
        self,
        parent_id: uuid.UUID,
        payload: ParentUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Parent:
        parent = await self.get_parent(parent_id, institution_id=institution_id)
        await self._validate_user(payload.user_id, institution_id=institution_id)

        for field in (
            "first_name",
            "last_name",
            "email",
            "phone",
            "occupation",
            "address",
            "user_id",
            "is_active",
        ):
            value = getattr(payload, field)
            if value is not None:
                setattr(parent, field, value)

        if payload.student_ids is not None:
            await self._validate_students(
                payload.student_ids, institution_id=institution_id
            )
            await self.parents.set_students(parent.id, payload.student_ids)
            self.db.expire(parent, ["students"])

        parent.updated_by = actor_id
        await self.db.flush()
        return await self.get_parent(parent.id, institution_id=institution_id)

    async def delete_parent(
        self,
        parent_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        parent = await self.get_parent(parent_id, institution_id=institution_id)
        await self.parents.soft_delete(parent, deleted_by=actor_id)
