"""AssetAllocation request/response schemas and allocate/return actions."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.inventory import AssetAllocationStatus, AssetBrief


class AssetAllocationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    asset_id: uuid.UUID
    asset: Optional[AssetBrief] = None
    allocated_to_type: Optional[str] = None
    allocated_to_name: Optional[str] = None
    allocated_date: Optional[date] = None
    returned_date: Optional[date] = None
    status: AssetAllocationStatus
    is_active: bool
    created_at: datetime
    updated_at: datetime


class AssetAllocationCreate(BaseModel):
    asset_id: uuid.UUID
    allocated_to_type: Optional[str] = Field(None, max_length=32)
    allocated_to_name: Optional[str] = Field(None, max_length=200)
    allocated_date: Optional[date] = None


class AssetReturnIn(BaseModel):
    returned_date: Optional[date] = None
