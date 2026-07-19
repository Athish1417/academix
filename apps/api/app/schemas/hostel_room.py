"""Hostel room request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.hostel_floor import HostelFloorBrief


class HostelRoomOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    hostel_floor_id: uuid.UUID
    hostel_floor: Optional[HostelFloorBrief] = None
    room_number: str
    capacity: Optional[int] = None
    room_type: Optional[str] = None
    status: str
    # Computed by the service: number of beds with status 'available' in this room.
    available_beds: int = 0
    created_at: datetime
    updated_at: datetime


class HostelRoomCreate(BaseModel):
    hostel_floor_id: uuid.UUID
    room_number: str = Field(..., min_length=1, max_length=40)
    capacity: Optional[int] = Field(None, ge=0, le=100000)
    room_type: Optional[str] = Field(None, max_length=40)
    status: str = Field("available", max_length=16)


class HostelRoomUpdate(BaseModel):
    hostel_floor_id: Optional[uuid.UUID] = None
    room_number: Optional[str] = Field(None, min_length=1, max_length=40)
    capacity: Optional[int] = Field(None, ge=0, le=100000)
    room_type: Optional[str] = Field(None, max_length=40)
    status: Optional[str] = Field(None, max_length=16)
