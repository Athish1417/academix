"""Hostel building request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.academics import TeacherBrief
from app.schemas.facilities import HostelGender


class HostelBuildingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str
    gender: HostelGender
    warden_id: Optional[uuid.UUID] = None
    warden: Optional[TeacherBrief] = None
    monthly_fee: float
    created_at: datetime
    updated_at: datetime


class HostelBuildingCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    code: str = Field(..., min_length=1, max_length=40)
    gender: HostelGender = HostelGender.co_ed
    warden_id: Optional[uuid.UUID] = None
    monthly_fee: float = Field(0.0, ge=0)


class HostelBuildingUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=160)
    code: Optional[str] = Field(None, min_length=1, max_length=40)
    gender: Optional[HostelGender] = None
    warden_id: Optional[uuid.UUID] = None
    monthly_fee: Optional[float] = Field(None, ge=0)
