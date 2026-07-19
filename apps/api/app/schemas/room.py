"""Room request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.operations import RoomType


class RoomOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str
    building: Optional[str] = None
    capacity: Optional[int] = None
    room_type: RoomType
    is_active: bool
    created_at: datetime
    updated_at: datetime


class RoomCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    code: str = Field(..., min_length=1, max_length=40)
    building: Optional[str] = Field(None, max_length=120)
    capacity: Optional[int] = Field(None, ge=0, le=100000)
    room_type: RoomType = RoomType.classroom


class RoomUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=120)
    code: Optional[str] = Field(None, min_length=1, max_length=40)
    building: Optional[str] = Field(None, max_length=120)
    capacity: Optional[int] = Field(None, ge=0, le=100000)
    room_type: Optional[RoomType] = None
    is_active: Optional[bool] = None
