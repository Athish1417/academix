"""Driver request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.facilities import DriverStatus


class DriverOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    license_number: str
    phone: Optional[str] = None
    status: DriverStatus
    address: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class DriverCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    license_number: str = Field(..., min_length=1, max_length=60)
    phone: Optional[str] = Field(None, max_length=50)
    status: DriverStatus = DriverStatus.active
    address: Optional[str] = Field(None, max_length=500)


class DriverUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=160)
    license_number: Optional[str] = Field(None, min_length=1, max_length=60)
    phone: Optional[str] = Field(None, max_length=50)
    status: Optional[DriverStatus] = None
    address: Optional[str] = Field(None, max_length=500)
    is_active: Optional[bool] = None
