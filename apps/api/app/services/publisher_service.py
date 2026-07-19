"""Publisher business logic (CRUD)."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException
from app.core.pagination import PageParams
from app.models.publisher import Publisher
from app.repositories.publisher_repo import PublisherRepository
from app.schemas.publisher import PublisherCreate, PublisherUpdate

_SEARCH_FIELDS = ("name", "email")


class PublisherService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.publishers = PublisherRepository(db)

    async def list_publishers(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Publisher], int]:
        rows, total = await self.publishers.list_and_count(
            institution_id=institution_id,
            filters={"is_active": is_active},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_publisher(
        self, publisher_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Publisher:
        publisher = await self.publishers.get(publisher_id, institution_id=institution_id)
        if publisher is None:
            raise NotFoundException("Publisher not found")
        return publisher

    async def create_publisher(
        self,
        payload: PublisherCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Publisher:
        publisher = Publisher(
            name=payload.name,
            address=payload.address,
            phone=payload.phone,
            email=payload.email,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.publishers.add(publisher)
        return await self.get_publisher(publisher.id, institution_id=institution_id)

    async def update_publisher(
        self,
        publisher_id: uuid.UUID,
        payload: PublisherUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Publisher:
        publisher = await self.get_publisher(publisher_id, institution_id=institution_id)

        if payload.name is not None:
            publisher.name = payload.name
        if payload.address is not None:
            publisher.address = payload.address
        if payload.phone is not None:
            publisher.phone = payload.phone
        if payload.email is not None:
            publisher.email = payload.email
        if payload.is_active is not None:
            publisher.is_active = payload.is_active

        publisher.updated_by = actor_id
        await self.db.flush()
        return await self.get_publisher(publisher.id, institution_id=institution_id)

    async def delete_publisher(
        self,
        publisher_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        publisher = await self.get_publisher(publisher_id, institution_id=institution_id)
        await self.publishers.soft_delete(publisher, deleted_by=actor_id)
