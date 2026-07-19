"""Route stop request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime, time
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class RouteStopOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    route_id: uuid.UUID
    name: str
    sequence: int
    pickup_time: Optional[time] = None
    fare: Optional[float] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class RouteStopCreate(BaseModel):
    route_id: uuid.UUID
    name: str = Field(..., min_length=1, max_length=160)
    sequence: int = Field(0, ge=0, le=100000)
    pickup_time: Optional[time] = None
    fare: Optional[float] = Field(None, ge=0)


class RouteStopUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=160)
    sequence: Optional[int] = Field(None, ge=0, le=100000)
    pickup_time: Optional[time] = None
    fare: Optional[float] = Field(None, ge=0)
    is_active: Optional[bool] = None
