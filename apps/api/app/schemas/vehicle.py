"""Vehicle request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.facilities import DriverBrief, VehicleStatus


class VehicleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    registration_number: str
    model: Optional[str] = None
    capacity: Optional[int] = None
    vehicle_type: Optional[str] = None
    status: VehicleStatus
    driver_id: Optional[uuid.UUID] = None
    driver: Optional[DriverBrief] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class VehicleCreate(BaseModel):
    registration_number: str = Field(..., min_length=1, max_length=40)
    model: Optional[str] = Field(None, max_length=120)
    capacity: Optional[int] = Field(None, ge=0, le=1000)
    vehicle_type: Optional[str] = Field(None, max_length=40)
    status: VehicleStatus = VehicleStatus.active
    driver_id: Optional[uuid.UUID] = None


class VehicleUpdate(BaseModel):
    registration_number: Optional[str] = Field(None, min_length=1, max_length=40)
    model: Optional[str] = Field(None, max_length=120)
    capacity: Optional[int] = Field(None, ge=0, le=1000)
    vehicle_type: Optional[str] = Field(None, max_length=40)
    status: Optional[VehicleStatus] = None
    driver_id: Optional[uuid.UUID] = None
    is_active: Optional[bool] = None
