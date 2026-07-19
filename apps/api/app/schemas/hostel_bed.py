"""Hostel bed request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.facilities import BedStatus, HostelRoomBrief


class HostelBedOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    hostel_room_id: uuid.UUID
    hostel_room: Optional[HostelRoomBrief] = None
    bed_number: str
    status: BedStatus
    created_at: datetime
    updated_at: datetime


class HostelBedCreate(BaseModel):
    hostel_room_id: uuid.UUID
    bed_number: str = Field(..., min_length=1, max_length=40)
    status: BedStatus = BedStatus.available


class HostelBedUpdate(BaseModel):
    hostel_room_id: Optional[uuid.UUID] = None
    bed_number: Optional[str] = Field(None, min_length=1, max_length=40)
    status: Optional[BedStatus] = None
