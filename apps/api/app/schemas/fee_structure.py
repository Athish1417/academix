"""Fee structure + line item request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.academics import ProgramBrief
from app.schemas.finance import FeeCategoryBrief
from app.schemas.operations import AcademicYearBrief


class FeeStructureItemIn(BaseModel):
    fee_category_id: uuid.UUID
    amount: float = Field(..., ge=0)
    label: Optional[str] = Field(None, max_length=160)


class FeeStructureItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    fee_category_id: uuid.UUID
    fee_category: Optional[FeeCategoryBrief] = None
    label: Optional[str] = None
    amount: float


class FeeStructureOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str
    description: Optional[str] = None
    program_id: Optional[uuid.UUID] = None
    program: Optional[ProgramBrief] = None
    academic_year_id: Optional[uuid.UUID] = None
    academic_year: Optional[AcademicYearBrief] = None
    fine_per_day: float
    items: list[FeeStructureItemOut] = Field(default_factory=list)
    # Sum of item amounts; populated by the service serialize helper.
    total: float = 0.0
    is_active: bool
    created_at: datetime
    updated_at: datetime


class FeeStructureCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    code: str = Field(..., min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    program_id: Optional[uuid.UUID] = None
    academic_year_id: Optional[uuid.UUID] = None
    fine_per_day: float = Field(0.0, ge=0)
    items: list[FeeStructureItemIn] = Field(default_factory=list)


class FeeStructureUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=160)
    code: Optional[str] = Field(None, min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    program_id: Optional[uuid.UUID] = None
    academic_year_id: Optional[uuid.UUID] = None
    fine_per_day: Optional[float] = Field(None, ge=0)
    # When provided, replaces the full set of items.
    items: Optional[list[FeeStructureItemIn]] = None
    is_active: Optional[bool] = None
