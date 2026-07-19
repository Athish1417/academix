"""Fee structure business logic: line items, FK validation, total computation."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.fee_structure import FeeStructure, FeeStructureItem
from app.repositories.academic_year_repo import AcademicYearRepository
from app.repositories.fee_category_repo import FeeCategoryRepository
from app.repositories.fee_structure_repo import FeeStructureRepository
from app.repositories.program_repo import ProgramRepository
from app.schemas.fee_structure import (
    FeeStructureCreate,
    FeeStructureItemIn,
    FeeStructureOut,
    FeeStructureUpdate,
)

_SEARCH_FIELDS = ("name", "code")


class FeeStructureService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.structures = FeeStructureRepository(db)
        self.categories = FeeCategoryRepository(db)
        self.programs = ProgramRepository(db)
        self.years = AcademicYearRepository(db)

    @staticmethod
    def serialize(structure: FeeStructure) -> FeeStructureOut:
        out = FeeStructureOut.model_validate(structure)
        out.total = sum(item.amount for item in structure.items)
        return out

    async def list_fee_structures(
        self, *, institution_id: uuid.UUID, params: PageParams,
        program_id: Optional[uuid.UUID] = None,
        academic_year_id: Optional[uuid.UUID] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[FeeStructure], int]:
        rows, total = await self.structures.list_and_count(
            institution_id=institution_id,
            filters={
                "program_id": program_id,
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

    async def get_fee_structure(
        self, structure_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> FeeStructure:
        structure = await self.structures.get(structure_id, institution_id=institution_id)
        if structure is None:
            raise NotFoundException("Fee structure not found")
        return structure

    async def _validate_program(
        self, program_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if program_id is None:
            return
        if await self.programs.get(program_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown program_id",
                details=[{"field": "program_id", "message": "Unknown program id"}],
            )

    async def _validate_academic_year(
        self, academic_year_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if academic_year_id is None:
            return
        if await self.years.get(academic_year_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown academic_year_id",
                details=[
                    {"field": "academic_year_id", "message": "Unknown academic year id"}
                ],
            )

    async def _make_items(
        self, items: list[FeeStructureItemIn], *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> list[FeeStructureItem]:
        rows: list[FeeStructureItem] = []
        for item in items:
            if await self.categories.get(
                item.fee_category_id, institution_id=institution_id
            ) is None:
                raise ValidationException(
                    "Unknown fee_category_id",
                    details=[
                        {"field": "fee_category_id", "message": "Unknown fee category id"}
                    ],
                )
            rows.append(
                FeeStructureItem(
                    fee_category_id=item.fee_category_id,
                    amount=item.amount,
                    label=item.label,
                    institution_id=institution_id,
                    created_by=actor_id,
                    updated_by=actor_id,
                )
            )
        return rows

    async def create_fee_structure(
        self, payload: FeeStructureCreate, *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> FeeStructure:
        if await self.structures.get_by_code(payload.code, institution_id=institution_id):
            raise ConflictException("A fee structure with this code already exists")
        await self._validate_program(payload.program_id, institution_id=institution_id)
        await self._validate_academic_year(
            payload.academic_year_id, institution_id=institution_id
        )
        structure = FeeStructure(
            name=payload.name,
            code=payload.code,
            description=payload.description,
            program_id=payload.program_id,
            academic_year_id=payload.academic_year_id,
            fine_per_day=payload.fine_per_day,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        structure.items = await self._make_items(
            payload.items, institution_id=institution_id, actor_id=actor_id
        )
        await self.structures.add(structure)
        return await self.get_fee_structure(structure.id, institution_id=institution_id)

    async def update_fee_structure(
        self, structure_id: uuid.UUID, payload: FeeStructureUpdate, *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> FeeStructure:
        structure = await self.get_fee_structure(structure_id, institution_id=institution_id)
        if payload.code is not None and payload.code.lower() != structure.code.lower():
            if await self.structures.get_by_code(payload.code, institution_id=institution_id):
                raise ConflictException("A fee structure with this code already exists")
            structure.code = payload.code
        if payload.name is not None:
            structure.name = payload.name
        if payload.description is not None:
            structure.description = payload.description
        if payload.program_id is not None:
            await self._validate_program(payload.program_id, institution_id=institution_id)
            structure.program_id = payload.program_id
        if payload.academic_year_id is not None:
            await self._validate_academic_year(
                payload.academic_year_id, institution_id=institution_id
            )
            structure.academic_year_id = payload.academic_year_id
        if payload.fine_per_day is not None:
            structure.fine_per_day = payload.fine_per_day
        if payload.is_active is not None:
            structure.is_active = payload.is_active
        if payload.items is not None:
            structure.items = await self._make_items(
                payload.items, institution_id=institution_id, actor_id=actor_id
            )
        structure.updated_by = actor_id
        await self.db.flush()
        return await self.get_fee_structure(structure.id, institution_id=institution_id)

    async def delete_fee_structure(
        self, structure_id: uuid.UUID, *, institution_id: uuid.UUID, actor_id: uuid.UUID
    ) -> None:
        structure = await self.get_fee_structure(structure_id, institution_id=institution_id)
        await self.structures.soft_delete(structure, deleted_by=actor_id)
