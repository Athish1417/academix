"""Hostel allocation request/response schemas."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.academics import StudentBrief
from app.schemas.facilities import HostelAllocationStatus, HostelBedBrief


class HostelAllocationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    student_id: uuid.UUID
    student: Optional[StudentBrief] = None
    hostel_bed_id: Optional[uuid.UUID] = None
    hostel_bed: Optional[HostelBedBrief] = None
    allocated_date: Optional[date] = None
    vacated_date: Optional[date] = None
    status: HostelAllocationStatus
    fee_amount: float
    created_at: datetime
    updated_at: datetime


class AllocationCreate(BaseModel):
    student_id: uuid.UUID
    hostel_bed_id: uuid.UUID
    allocated_date: Optional[date] = None
    fee_amount: Optional[float] = Field(None, ge=0)


class VacateIn(BaseModel):
    vacated_date: Optional[date] = None
