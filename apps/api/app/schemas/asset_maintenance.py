"""AssetMaintenance request/response schemas."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.inventory import AssetBrief, MaintenanceStatus


class AssetMaintenanceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    asset_id: uuid.UUID
    asset: Optional[AssetBrief] = None
    maintenance_date: Optional[date] = None
    description: Optional[str] = None
    cost: Optional[float] = None
    status: MaintenanceStatus
    performed_by: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class AssetMaintenanceCreate(BaseModel):
    asset_id: uuid.UUID
    maintenance_date: Optional[date] = None
    description: Optional[str] = Field(None, max_length=500)
    cost: Optional[float] = Field(None, ge=0)
    status: MaintenanceStatus = MaintenanceStatus.scheduled
    performed_by: Optional[str] = Field(None, max_length=200)


class AssetMaintenanceUpdate(BaseModel):
    maintenance_date: Optional[date] = None
    description: Optional[str] = Field(None, max_length=500)
    cost: Optional[float] = Field(None, ge=0)
    status: Optional[MaintenanceStatus] = None
    performed_by: Optional[str] = Field(None, max_length=200)
