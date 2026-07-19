"""Route request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.facilities import RouteStopBrief, VehicleBrief


class RouteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str
    description: Optional[str] = None
    fare: float
    vehicle_id: Optional[uuid.UUID] = None
    vehicle: Optional[VehicleBrief] = None
    stops: list[RouteStopBrief] = Field(default_factory=list)
    is_active: bool
    created_at: datetime
    updated_at: datetime


class RouteCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    code: str = Field(..., min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    fare: float = Field(0.0, ge=0)
    vehicle_id: Optional[uuid.UUID] = None


class RouteUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=160)
    code: Optional[str] = Field(None, min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    fare: Optional[float] = Field(None, ge=0)
    vehicle_id: Optional[uuid.UUID] = None
    is_active: Optional[bool] = None
