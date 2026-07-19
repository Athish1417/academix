"""Author business logic (CRUD)."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException
from app.core.pagination import PageParams
from app.models.author import Author
from app.repositories.author_repo import AuthorRepository
from app.schemas.author import AuthorCreate, AuthorUpdate

_SEARCH_FIELDS = ("name",)


class AuthorService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.authors = AuthorRepository(db)

    async def list_authors(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Author], int]:
        rows, total = await self.authors.list_and_count(
            institution_id=institution_id,
            filters={"is_active": is_active},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_author(
        self, author_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Author:
        author = await self.authors.get(author_id, institution_id=institution_id)
        if author is None:
            raise NotFoundException("Author not found")
        return author

    async def create_author(
        self,
        payload: AuthorCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Author:
        author = Author(
            name=payload.name,
            bio=payload.bio,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.authors.add(author)
        return await self.get_author(author.id, institution_id=institution_id)

    async def update_author(
        self,
        author_id: uuid.UUID,
        payload: AuthorUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Author:
        author = await self.get_author(author_id, institution_id=institution_id)

        if payload.name is not None:
            author.name = payload.name
        if payload.bio is not None:
            author.bio = payload.bio
        if payload.is_active is not None:
            author.is_active = payload.is_active

        author.updated_by = actor_id
        await self.db.flush()
        return await self.get_author(author.id, institution_id=institution_id)

    async def delete_author(
        self,
        author_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        author = await self.get_author(author_id, institution_id=institution_id)
        await self.authors.soft_delete(author, deleted_by=actor_id)
