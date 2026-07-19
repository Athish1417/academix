"""AssetAllocation data access."""
from __future__ import annotations

from app.models.asset_allocation import AssetAllocation
from app.repositories.base import BaseRepository


class AssetAllocationRepository(BaseRepository[AssetAllocation]):
    model = AssetAllocation
