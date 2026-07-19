"""Concession business logic: unique code CRUD."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException
from app.core.pagination import PageParams
from app.models.concession import Concession
from app.repositories.concession_repo import ConcessionRepository
from app.schemas.concession import ConcessionCreate, ConcessionUpdate

_SEARCH_FIELDS = ("name", "code")


class ConcessionService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.concessions = ConcessionRepository(db)

    async def list_concessions(
        self, *, institution_id: uuid.UUID, params: PageParams,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Concession], int]:
        rows, total = await self.concessions.list_and_count(
            institution_id=institution_id,
            filters={"is_active": is_active},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_concession(
        self, concession_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Concession:
        concession = await self.concessions.get(
            concession_id, institution_id=institution_id
        )
        if concession is None:
            raise NotFoundException("Concession not found")
        return concession

    async def create_concession(
        self, payload: ConcessionCreate, *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> Concession:
        if await self.concessions.get_by_code(payload.code, institution_id=institution_id):
            raise ConflictException("A concession with this code already exists")
        concession = Concession(
            name=payload.name,
            code=payload.code,
            description=payload.description,
            concession_type=payload.concession_type.value,
            value=payload.value,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.concessions.add(concession)
        return await self.get_concession(concession.id, institution_id=institution_id)

    async def update_concession(
        self, concession_id: uuid.UUID, payload: ConcessionUpdate, *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> Concession:
        concession = await self.get_concession(concession_id, institution_id=institution_id)
        if payload.code is not None and payload.code.lower() != concession.code.lower():
            if await self.concessions.get_by_code(payload.code, institution_id=institution_id):
                raise ConflictException("A concession with this code already exists")
            concession.code = payload.code
        if payload.name is not None:
            concession.name = payload.name
        if payload.description is not None:
            concession.description = payload.description
        if payload.concession_type is not None:
            concession.concession_type = payload.concession_type.value
        if payload.value is not None:
            concession.value = payload.value
        if payload.is_active is not None:
            concession.is_active = payload.is_active
        concession.updated_by = actor_id
        await self.db.flush()
        return await self.get_concession(concession.id, institution_id=institution_id)

    async def delete_concession(
        self, concession_id: uuid.UUID, *, institution_id: uuid.UUID, actor_id: uuid.UUID
    ) -> None:
        concession = await self.get_concession(concession_id, institution_id=institution_id)
        await self.concessions.soft_delete(concession, deleted_by=actor_id)
