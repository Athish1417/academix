"""Exam type business logic: unique code within a tenant."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException
from app.core.pagination import PageParams
from app.models.exam_type import ExamType
from app.repositories.exam_type_repo import ExamTypeRepository
from app.schemas.exam_type import ExamTypeCreate, ExamTypeUpdate

_SEARCH_FIELDS = ("name", "code")


class ExamTypeService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.exam_types = ExamTypeRepository(db)

    async def list_exam_types(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        is_active: Optional[bool] = None,
    ) -> tuple[list[ExamType], int]:
        rows, total = await self.exam_types.list_and_count(
            institution_id=institution_id,
            filters={"is_active": is_active},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_exam_type(
        self, exam_type_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> ExamType:
        exam_type = await self.exam_types.get(exam_type_id, institution_id=institution_id)
        if exam_type is None:
            raise NotFoundException("Exam type not found")
        return exam_type

    async def create_exam_type(
        self,
        payload: ExamTypeCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> ExamType:
        if await self.exam_types.get_by_code(payload.code, institution_id=institution_id):
            raise ConflictException("An exam type with this code already exists")

        exam_type = ExamType(
            name=payload.name,
            code=payload.code,
            description=payload.description,
            weightage=payload.weightage,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.exam_types.add(exam_type)
        return await self.get_exam_type(exam_type.id, institution_id=institution_id)

    async def update_exam_type(
        self,
        exam_type_id: uuid.UUID,
        payload: ExamTypeUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> ExamType:
        exam_type = await self.get_exam_type(exam_type_id, institution_id=institution_id)

        if payload.code is not None and payload.code.lower() != exam_type.code.lower():
            if await self.exam_types.get_by_code(
                payload.code, institution_id=institution_id
            ):
                raise ConflictException("An exam type with this code already exists")
            exam_type.code = payload.code
        if payload.name is not None:
            exam_type.name = payload.name
        if payload.description is not None:
            exam_type.description = payload.description
        if payload.weightage is not None:
            exam_type.weightage = payload.weightage
        if payload.is_active is not None:
            exam_type.is_active = payload.is_active

        exam_type.updated_by = actor_id
        await self.db.flush()
        return await self.get_exam_type(exam_type.id, institution_id=institution_id)

    async def delete_exam_type(
        self,
        exam_type_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        exam_type = await self.get_exam_type(exam_type_id, institution_id=institution_id)
        await self.exam_types.soft_delete(exam_type, deleted_by=actor_id)
