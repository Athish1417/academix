"""PurchaseRecord request/response schemas."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.inventory import AssetBrief, VendorBrief


class PurchaseRecordOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    vendor_id: Optional[uuid.UUID] = None
    vendor: Optional[VendorBrief] = None
    asset_id: Optional[uuid.UUID] = None
    asset: Optional[AssetBrief] = None
    purchase_date: Optional[date] = None
    amount: float
    invoice_number: Optional[str] = None
    quantity: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


class PurchaseRecordCreate(BaseModel):
    vendor_id: Optional[uuid.UUID] = None
    asset_id: Optional[uuid.UUID] = None
    purchase_date: Optional[date] = None
    amount: float = Field(0.0, ge=0)
    invoice_number: Optional[str] = Field(None, max_length=80)
    quantity: int = Field(1, ge=0, le=1000000)


class PurchaseRecordUpdate(BaseModel):
    vendor_id: Optional[uuid.UUID] = None
    asset_id: Optional[uuid.UUID] = None
    purchase_date: Optional[date] = None
    amount: Optional[float] = Field(None, ge=0)
    invoice_number: Optional[str] = Field(None, max_length=80)
    quantity: Optional[int] = Field(None, ge=0, le=1000000)
