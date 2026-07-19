"""Term business logic: academic-year FK rules within a tenant."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.term import Term
from app.repositories.academic_year_repo import AcademicYearRepository
from app.repositories.term_repo import TermRepository
from app.schemas.term import TermCreate, TermUpdate

_SEARCH_FIELDS = ("name",)


class TermService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.terms = TermRepository(db)
        self.years = AcademicYearRepository(db)

    async def list_terms(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        academic_year_id: Optional[uuid.UUID] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Term], int]:
        rows, total = await self.terms.list_and_count(
            institution_id=institution_id,
            filters={
                "academic_year_id": academic_year_id,
                "is_active": is_active,
            },
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_term(
        self, term_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Term:
        term = await self.terms.get(term_id, institution_id=institution_id)
        if term is None:
            raise NotFoundException("Term not found")
        return term

    async def _require_academic_year(
        self, academic_year_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        if await self.years.get(academic_year_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown academic_year_id",
                details=[
                    {"field": "academic_year_id", "message": "Unknown academic year id"}
                ],
            )

    async def create_term(
        self,
        payload: TermCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Term:
        await self._require_academic_year(
            payload.academic_year_id, institution_id=institution_id
        )

        term = Term(
            name=payload.name,
            academic_year_id=payload.academic_year_id,
            start_date=payload.start_date,
            end_date=payload.end_date,
            term_order=payload.term_order,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.terms.add(term)
        return await self.get_term(term.id, institution_id=institution_id)

    async def update_term(
        self,
        term_id: uuid.UUID,
        payload: TermUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Term:
        term = await self.get_term(term_id, institution_id=institution_id)

        if payload.name is not None:
            term.name = payload.name
        if payload.academic_year_id is not None:
            await self._require_academic_year(
                payload.academic_year_id, institution_id=institution_id
            )
            term.academic_year_id = payload.academic_year_id
        if payload.start_date is not None:
            term.start_date = payload.start_date
        if payload.end_date is not None:
            term.end_date = payload.end_date
        if payload.term_order is not None:
            term.term_order = payload.term_order
        if payload.is_active is not None:
            term.is_active = payload.is_active

        term.updated_by = actor_id
        await self.db.flush()
        return await self.get_term(term.id, institution_id=institution_id)

    async def delete_term(
        self,
        term_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        term = await self.get_term(term_id, institution_id=institution_id)
        await self.terms.soft_delete(term, deleted_by=actor_id)
