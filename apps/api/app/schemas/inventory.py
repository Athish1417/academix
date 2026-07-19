"""Shared enums and brief DTOs for the Phase 4 inventory & assets domain."""
from __future__ import annotations

import uuid
from enum import Enum

from pydantic import BaseModel, ConfigDict


class AssetStatus(str, Enum):
    available = "available"
    issued = "issued"
    damaged = "damaged"
    maintenance = "maintenance"
    disposed = "disposed"


class AssetAllocationStatus(str, Enum):
    issued = "issued"
    returned = "returned"


class MaintenanceStatus(str, Enum):
    scheduled = "scheduled"
    in_progress = "in_progress"
    completed = "completed"


class AssetCategoryBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str


class VendorBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str


class AssetBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    asset_tag: str
    status: AssetStatus


__all__ = [
    "AssetStatus",
    "AssetAllocationStatus",
    "MaintenanceStatus",
    "AssetCategoryBrief",
    "VendorBrief",
    "AssetBrief",
]
