"""AssetCategory business logic: unique code + CRUD."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException
from app.core.pagination import PageParams
from app.models.asset_category import AssetCategory
from app.repositories.asset_category_repo import AssetCategoryRepository
from app.schemas.asset_category import AssetCategoryCreate, AssetCategoryUpdate

_SEARCH_FIELDS = ("name", "code")


class AssetCategoryService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.categories = AssetCategoryRepository(db)

    async def list_categories(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        is_active: Optional[bool] = None,
    ) -> tuple[list[AssetCategory], int]:
        rows, total = await self.categories.list_and_count(
            institution_id=institution_id,
            filters={"is_active": is_active},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_category(
        self, category_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> AssetCategory:
        category = await self.categories.get(category_id, institution_id=institution_id)
        if category is None:
            raise NotFoundException("Asset category not found")
        return category

    async def create_category(
        self,
        payload: AssetCategoryCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> AssetCategory:
        if await self.categories.get_by_code(
            payload.code, institution_id=institution_id
        ):
            raise ConflictException("An asset category with this code already exists")
        category = AssetCategory(
            name=payload.name,
            code=payload.code,
            description=payload.description,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.categories.add(category)
        return await self.get_category(category.id, institution_id=institution_id)

    async def update_category(
        self,
        category_id: uuid.UUID,
        payload: AssetCategoryUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> AssetCategory:
        category = await self.get_category(category_id, institution_id=institution_id)

        if payload.code is not None and payload.code.lower() != category.code.lower():
            if await self.categories.get_by_code(
                payload.code, institution_id=institution_id
            ):
                raise ConflictException(
                    "An asset category with this code already exists"
                )
            category.code = payload.code
        if payload.name is not None:
            category.name = payload.name
        if payload.description is not None:
            category.description = payload.description
        if payload.is_active is not None:
            category.is_active = payload.is_active

        category.updated_by = actor_id
        await self.db.flush()
        return await self.get_category(category.id, institution_id=institution_id)

    async def delete_category(
        self,
        category_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        category = await self.get_category(category_id, institution_id=institution_id)
        await self.categories.soft_delete(category, deleted_by=actor_id)
