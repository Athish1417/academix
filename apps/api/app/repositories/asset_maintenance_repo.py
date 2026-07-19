"""AssetMaintenance data access."""
from __future__ import annotations

from app.models.asset_maintenance import AssetMaintenance
from app.repositories.base import BaseRepository


class AssetMaintenanceRepository(BaseRepository[AssetMaintenance]):
    model = AssetMaintenance
