"""Hostel floor request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.facilities import HostelBuildingBrief


class HostelFloorBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    floor_number: int
    hostel_building_id: uuid.UUID


class HostelFloorOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    hostel_building_id: uuid.UUID
    hostel_building: Optional[HostelBuildingBrief] = None
    name: str
    floor_number: int
    created_at: datetime
    updated_at: datetime


class HostelFloorCreate(BaseModel):
    hostel_building_id: uuid.UUID
    name: str = Field(..., min_length=1, max_length=80)
    floor_number: int = Field(0, ge=0)


class HostelFloorUpdate(BaseModel):
    hostel_building_id: Optional[uuid.UUID] = None
    name: Optional[str] = Field(None, min_length=1, max_length=80)
    floor_number: Optional[int] = Field(None, ge=0)
