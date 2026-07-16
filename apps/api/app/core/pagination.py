"""Pagination helpers: query params, meta envelope, and a paginate() helper."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Generic, Sequence, TypeVar

from fastapi import Query
from pydantic import BaseModel

T = TypeVar("T")

DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 100


class Meta(BaseModel):
    page: int
    page_size: int
    total: int
    total_pages: int


class PageParams:
    """FastAPI dependency capturing the standard list query params."""

    def __init__(
        self,
        page: int = Query(1, ge=1, description="1-based page number"),
        page_size: int = Query(
            DEFAULT_PAGE_SIZE, ge=1, le=MAX_PAGE_SIZE, description="Items per page (max 100)"
        ),
        sort: str | None = Query(
            None, description="Sort field, prefix with '-' for descending (e.g. -created_at)"
        ),
        search: str | None = Query(None, description="Free-text search"),
    ) -> None:
        self.page = page
        self.page_size = page_size
        self.sort = sort
        self.search = search

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size

    @property
    def limit(self) -> int:
        return self.page_size


@dataclass
class Page(Generic[T]):
    items: Sequence[T]
    meta: Meta


def build_meta(total: int, page: int, page_size: int) -> Meta:
    total_pages = (total + page_size - 1) // page_size if page_size else 0
    return Meta(page=page, page_size=page_size, total=total, total_pages=total_pages)


def paginate(items: Sequence[T], total: int, params: PageParams) -> Page[T]:
    return Page(items=items, meta=build_meta(total, params.page, params.page_size))
