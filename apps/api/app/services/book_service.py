"""Book business logic: category/publisher FK rules + author assignment."""
from __future__ import annotations

import uuid
from typing import Optional, Sequence

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.author import Author
from app.models.book import Book
from app.repositories.author_repo import AuthorRepository
from app.repositories.book_category_repo import BookCategoryRepository
from app.repositories.book_repo import BookRepository
from app.repositories.publisher_repo import PublisherRepository
from app.schemas.book import BookCreate, BookUpdate

_SEARCH_FIELDS = ("title", "isbn")


class BookService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.books = BookRepository(db)
        self.categories = BookCategoryRepository(db)
        self.publishers = PublisherRepository(db)
        self.authors = AuthorRepository(db)

    async def list_books(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        book_category_id: Optional[uuid.UUID] = None,
        publisher_id: Optional[uuid.UUID] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Book], int]:
        rows, total = await self.books.list_and_count(
            institution_id=institution_id,
            filters={
                "book_category_id": book_category_id,
                "publisher_id": publisher_id,
                "is_active": is_active,
            },
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_book(self, book_id: uuid.UUID, *, institution_id: uuid.UUID) -> Book:
        book = await self.books.get(book_id, institution_id=institution_id)
        if book is None:
            raise NotFoundException("Book not found")
        return book

    async def _validate_category(
        self, book_category_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if book_category_id is None:
            return
        if await self.categories.get(book_category_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown book_category_id",
                details=[
                    {"field": "book_category_id", "message": "Unknown book category id"}
                ],
            )

    async def _validate_publisher(
        self, publisher_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if publisher_id is None:
            return
        if await self.publishers.get(publisher_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown publisher_id",
                details=[{"field": "publisher_id", "message": "Unknown publisher id"}],
            )

    async def _resolve_authors(
        self, author_ids: Sequence[uuid.UUID], *, institution_id: uuid.UUID
    ) -> list[Author]:
        authors = await self.authors.get_many(author_ids, institution_id=institution_id)
        if len(authors) != len(set(author_ids)):
            raise ValidationException(
                "One or more author_ids are invalid",
                details=[{"field": "author_ids", "message": "Unknown author id"}],
            )
        return authors

    async def create_book(
        self,
        payload: BookCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Book:
        await self._validate_category(
            payload.book_category_id, institution_id=institution_id
        )
        await self._validate_publisher(
            payload.publisher_id, institution_id=institution_id
        )
        authors = await self._resolve_authors(
            payload.author_ids, institution_id=institution_id
        )

        book = Book(
            title=payload.title,
            isbn=payload.isbn,
            edition=payload.edition,
            description=payload.description,
            book_category_id=payload.book_category_id,
            publisher_id=payload.publisher_id,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        book.authors = authors
        await self.books.add(book)
        return await self.get_book(book.id, institution_id=institution_id)

    async def update_book(
        self,
        book_id: uuid.UUID,
        payload: BookUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Book:
        book = await self.get_book(book_id, institution_id=institution_id)

        if payload.title is not None:
            book.title = payload.title
        if payload.isbn is not None:
            book.isbn = payload.isbn
        if payload.edition is not None:
            book.edition = payload.edition
        if payload.description is not None:
            book.description = payload.description
        if payload.book_category_id is not None:
            await self._validate_category(
                payload.book_category_id, institution_id=institution_id
            )
            book.book_category_id = payload.book_category_id
        if payload.publisher_id is not None:
            await self._validate_publisher(
                payload.publisher_id, institution_id=institution_id
            )
            book.publisher_id = payload.publisher_id
        if payload.author_ids is not None:
            book.authors = await self._resolve_authors(
                payload.author_ids, institution_id=institution_id
            )
        if payload.is_active is not None:
            book.is_active = payload.is_active

        book.updated_by = actor_id
        await self.db.flush()
        return await self.get_book(book.id, institution_id=institution_id)

    async def delete_book(
        self,
        book_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        book = await self.get_book(book_id, institution_id=institution_id)
        await self.books.soft_delete(book, deleted_by=actor_id)
