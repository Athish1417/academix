"""Asset request/response schemas and the inventory dashboard DTO."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.inventory import AssetCategoryBrief, AssetStatus, VendorBrief


class AssetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    asset_tag: str
    description: Optional[str] = None
    asset_category_id: Optional[uuid.UUID] = None
    asset_category: Optional[AssetCategoryBrief] = None
    vendor_id: Optional[uuid.UUID] = None
    vendor: Optional[VendorBrief] = None
    purchase_date: Optional[date] = None
    cost: Optional[float] = None
    quantity: int
    status: AssetStatus
    location: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class AssetCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    asset_tag: str = Field(..., min_length=1, max_length=60)
    description: Optional[str] = Field(None, max_length=1000)
    asset_category_id: Optional[uuid.UUID] = None
    vendor_id: Optional[uuid.UUID] = None
    purchase_date: Optional[date] = None
    cost: Optional[float] = Field(None, ge=0)
    quantity: int = Field(1, ge=0, le=1000000)
    status: AssetStatus = AssetStatus.available
    location: Optional[str] = Field(None, max_length=160)


class AssetUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    asset_tag: Optional[str] = Field(None, min_length=1, max_length=60)
    description: Optional[str] = Field(None, max_length=1000)
    asset_category_id: Optional[uuid.UUID] = None
    vendor_id: Optional[uuid.UUID] = None
    purchase_date: Optional[date] = None
    cost: Optional[float] = Field(None, ge=0)
    quantity: Optional[int] = Field(None, ge=0, le=1000000)
    status: Optional[AssetStatus] = None
    location: Optional[str] = Field(None, max_length=160)
    is_active: Optional[bool] = None


class InventoryDashboard(BaseModel):
    """Aggregate counts and value across all assets for an institution."""

    total_assets: int
    available: int
    issued: int
    damaged: int
    maintenance: int
    disposed: int
    total_value: float
