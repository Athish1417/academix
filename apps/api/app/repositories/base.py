"""Generic async repository with soft-delete and tenant scoping.

Repositories are the ONLY layer that touches the ORM/session for queries.
Services call these methods; routers never do.
"""
from __future__ import annotations

import uuid
from typing import Any, Generic, Optional, Sequence, Type, TypeVar

from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.base import Base

ModelType = TypeVar("ModelType", bound=Base)


class BaseRepository(Generic[ModelType]):
    model: Type[ModelType]

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    # ----- internal helpers ------------------------------------------------ #
    def _has(self, attr: str) -> bool:
        return hasattr(self.model, attr)

    def _base_select(
        self,
        institution_id: Optional[uuid.UUID],
        include_deleted: bool,
        deleted_only: bool = False,
    ) -> Select:
        stmt = select(self.model)
        if institution_id is not None and self._has("institution_id"):
            stmt = stmt.where(self.model.institution_id == institution_id)
        if self._has("deleted_at"):
            if deleted_only:
                # Surface only soft-deleted rows (for restore flows).
                stmt = stmt.where(self.model.deleted_at.is_not(None))
            elif not include_deleted:
                stmt = stmt.where(self.model.deleted_at.is_(None))
        return stmt

    def _apply_sort(self, stmt: Select, sort: Optional[str]) -> Select:
        if not sort:
            if self._has("created_at"):
                return stmt.order_by(self.model.created_at.desc())
            return stmt
        descending = sort.startswith("-")
        field = sort[1:] if descending else sort
        column = getattr(self.model, field, None)
        if column is None:
            return stmt
        return stmt.order_by(column.desc() if descending else column.asc())

    # ----- reads ----------------------------------------------------------- #
    async def get(
        self,
        entity_id: uuid.UUID,
        *,
        institution_id: Optional[uuid.UUID] = None,
        include_deleted: bool = False,
    ) -> Optional[ModelType]:
        stmt = self._base_select(institution_id, include_deleted).where(
            self.model.id == entity_id
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def list_and_count(
        self,
        *,
        institution_id: Optional[uuid.UUID] = None,
        filters: Optional[dict[str, Any]] = None,
        search: Optional[str] = None,
        search_fields: Optional[Sequence[str]] = None,
        sort: Optional[str] = None,
        offset: int = 0,
        limit: int = 20,
        include_deleted: bool = False,
        deleted_only: bool = False,
    ) -> tuple[Sequence[ModelType], int]:
        stmt = self._base_select(institution_id, include_deleted, deleted_only)
        stmt = self._apply_filters(stmt, filters)
        stmt = self._apply_search(stmt, search, search_fields)

        count_stmt = select(func.count()).select_from(stmt.order_by(None).subquery())
        total = (await self.db.execute(count_stmt)).scalar_one()

        stmt = self._apply_sort(stmt, sort).offset(offset).limit(limit)
        rows = (await self.db.execute(stmt)).scalars().unique().all()
        return rows, int(total)

    async def count(
        self,
        *,
        institution_id: Optional[uuid.UUID] = None,
        filters: Optional[dict[str, Any]] = None,
        include_deleted: bool = False,
    ) -> int:
        """Count rows matching optional equality filters (for dependency guards)."""
        stmt = self._apply_filters(
            self._base_select(institution_id, include_deleted), filters
        )
        count_stmt = select(func.count()).select_from(stmt.order_by(None).subquery())
        return int((await self.db.execute(count_stmt)).scalar_one())

    def _apply_filters(self, stmt: Select, filters: Optional[dict[str, Any]]) -> Select:
        if not filters:
            return stmt
        for key, value in filters.items():
            if value is None:
                continue
            column = getattr(self.model, key, None)
            if column is not None:
                stmt = stmt.where(column == value)
        return stmt

    def _apply_search(
        self, stmt: Select, search: Optional[str], search_fields: Optional[Sequence[str]]
    ) -> Select:
        if not search or not search_fields:
            return stmt
        pattern = f"%{search.lower()}%"
        clauses = []
        for field in search_fields:
            column = getattr(self.model, field, None)
            if column is not None:
                clauses.append(func.lower(column).like(pattern))
        if clauses:
            from sqlalchemy import or_

            stmt = stmt.where(or_(*clauses))
        return stmt

    # ----- writes ---------------------------------------------------------- #
    async def add(self, instance: ModelType) -> ModelType:
        self.db.add(instance)
        await self.db.flush()
        await self.db.refresh(instance)
        return instance

    async def flush(self) -> None:
        await self.db.flush()

    async def soft_delete(
        self, instance: ModelType, *, deleted_by: Optional[uuid.UUID] = None
    ) -> None:
        from datetime import datetime, timezone

        if self._has("deleted_at"):
            instance.deleted_at = datetime.now(timezone.utc)
        if self._has("is_active"):
            instance.is_active = False
        if self._has("deleted_by") and deleted_by is not None:
            instance.deleted_by = deleted_by
        await self.db.flush()
