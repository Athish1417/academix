"""BookCopy business logic: unique accession + book FK rules."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.book_copy import BookCopy
from app.repositories.book_copy_repo import BookCopyRepository
from app.repositories.book_repo import BookRepository
from app.schemas.book_copy import BookCopyCreate, BookCopyUpdate

_SEARCH_FIELDS = ("accession_number", "shelf")


class BookCopyService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.copies = BookCopyRepository(db)
        self.books = BookRepository(db)

    async def list_copies(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        book_id: Optional[uuid.UUID] = None,
        status: Optional[str] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[BookCopy], int]:
        rows, total = await self.copies.list_and_count(
            institution_id=institution_id,
            filters={
                "book_id": book_id,
                "status": status,
                "is_active": is_active,
            },
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_copy(
        self, copy_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> BookCopy:
        copy = await self.copies.get(copy_id, institution_id=institution_id)
        if copy is None:
            raise NotFoundException("Book copy not found")
        return copy

    async def _require_book(
        self, book_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        if await self.books.get(book_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown book_id",
                details=[{"field": "book_id", "message": "Unknown book id"}],
            )

    async def create_copy(
        self,
        payload: BookCopyCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> BookCopy:
        if await self.copies.get_by_accession(
            payload.accession_number, institution_id=institution_id
        ):
            raise ConflictException("A book copy with this accession number already exists")
        await self._require_book(payload.book_id, institution_id=institution_id)

        copy = BookCopy(
            book_id=payload.book_id,
            accession_number=payload.accession_number,
            status=payload.status.value,
            shelf=payload.shelf,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.copies.add(copy)
        return await self.get_copy(copy.id, institution_id=institution_id)

    async def update_copy(
        self,
        copy_id: uuid.UUID,
        payload: BookCopyUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> BookCopy:
        copy = await self.get_copy(copy_id, institution_id=institution_id)

        if (
            payload.accession_number is not None
            and payload.accession_number.lower() != copy.accession_number.lower()
        ):
            if await self.copies.get_by_accession(
                payload.accession_number, institution_id=institution_id
            ):
                raise ConflictException(
                    "A book copy with this accession number already exists"
                )
            copy.accession_number = payload.accession_number
        if payload.book_id is not None:
            await self._require_book(payload.book_id, institution_id=institution_id)
            copy.book_id = payload.book_id
        if payload.status is not None:
            copy.status = payload.status.value
        if payload.shelf is not None:
            copy.shelf = payload.shelf
        if payload.is_active is not None:
            copy.is_active = payload.is_active

        copy.updated_by = actor_id
        await self.db.flush()
        return await self.get_copy(copy.id, institution_id=institution_id)

    async def delete_copy(
        self,
        copy_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        copy = await self.get_copy(copy_id, institution_id=institution_id)
        await self.copies.soft_delete(copy, deleted_by=actor_id)
