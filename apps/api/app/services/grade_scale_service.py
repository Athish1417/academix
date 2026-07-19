"""Grade scale business logic: bands, default handling, grade computation."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException
from app.core.pagination import PageParams
from app.models.grade_scale import GradeBand, GradeScale
from app.repositories.grade_scale_repo import GradeScaleRepository
from app.schemas.grade_scale import GradeBandIn, GradeScaleCreate, GradeScaleUpdate

_SEARCH_FIELDS = ("name", "code")


def grade_for_percent(
    scale: Optional[GradeScale], percent: float
) -> tuple[Optional[str], Optional[float]]:
    """Map a percentage to (grade, grade_point) using the scale's bands."""
    if scale is None:
        return None, None
    for band in scale.bands:
        if band.min_percent <= percent <= band.max_percent:
            return band.grade, band.grade_point
    return None, None


class GradeScaleService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.scales = GradeScaleRepository(db)

    async def list_grade_scales(
        self, *, institution_id: uuid.UUID, params: PageParams,
        is_active: Optional[bool] = None,
    ) -> tuple[list[GradeScale], int]:
        rows, total = await self.scales.list_and_count(
            institution_id=institution_id,
            filters={"is_active": is_active},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_grade_scale(
        self, scale_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> GradeScale:
        scale = await self.scales.get(scale_id, institution_id=institution_id)
        if scale is None:
            raise NotFoundException("Grade scale not found")
        return scale

    def _make_bands(self, bands: list[GradeBandIn], *, institution_id, actor_id) -> list[GradeBand]:
        return [
            GradeBand(
                grade=b.grade,
                min_percent=b.min_percent,
                max_percent=b.max_percent,
                grade_point=b.grade_point,
                description=b.description,
                institution_id=institution_id,
                created_by=actor_id,
                updated_by=actor_id,
            )
            for b in bands
        ]

    async def create_grade_scale(
        self, payload: GradeScaleCreate, *, institution_id: uuid.UUID, actor_id: uuid.UUID
    ) -> GradeScale:
        if await self.scales.get_by_code(payload.code, institution_id=institution_id):
            raise ConflictException("A grade scale with this code already exists")
        if payload.is_default:
            await self.scales.clear_default(institution_id=institution_id)
        scale = GradeScale(
            name=payload.name,
            code=payload.code,
            description=payload.description,
            is_default=payload.is_default,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        scale.bands = self._make_bands(
            payload.bands, institution_id=institution_id, actor_id=actor_id
        )
        await self.scales.add(scale)
        return await self.get_grade_scale(scale.id, institution_id=institution_id)

    async def update_grade_scale(
        self, scale_id: uuid.UUID, payload: GradeScaleUpdate, *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> GradeScale:
        scale = await self.get_grade_scale(scale_id, institution_id=institution_id)
        if payload.code is not None and payload.code.lower() != scale.code.lower():
            if await self.scales.get_by_code(payload.code, institution_id=institution_id):
                raise ConflictException("A grade scale with this code already exists")
            scale.code = payload.code
        if payload.name is not None:
            scale.name = payload.name
        if payload.description is not None:
            scale.description = payload.description
        if payload.is_default is not None:
            if payload.is_default:
                await self.scales.clear_default(
                    institution_id=institution_id, except_id=scale.id
                )
            scale.is_default = payload.is_default
        if payload.is_active is not None:
            scale.is_active = payload.is_active
        if payload.bands is not None:
            scale.bands = self._make_bands(
                payload.bands, institution_id=institution_id, actor_id=actor_id
            )
        scale.updated_by = actor_id
        await self.db.flush()
        return await self.get_grade_scale(scale.id, institution_id=institution_id)

    async def delete_grade_scale(
        self, scale_id: uuid.UUID, *, institution_id: uuid.UUID, actor_id: uuid.UUID
    ) -> None:
        scale = await self.get_grade_scale(scale_id, institution_id=institution_id)
        await self.scales.soft_delete(scale, deleted_by=actor_id)
