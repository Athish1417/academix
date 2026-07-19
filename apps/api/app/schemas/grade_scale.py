"""Grade scale + band request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator


class GradeBandIn(BaseModel):
    grade: str = Field(..., min_length=1, max_length=8)
    min_percent: float = Field(..., ge=0, le=100)
    max_percent: float = Field(..., ge=0, le=100)
    grade_point: Optional[float] = Field(None, ge=0, le=10)
    description: Optional[str] = Field(None, max_length=120)

    @model_validator(mode="after")
    def _check_range(self) -> "GradeBandIn":
        if self.max_percent < self.min_percent:
            raise ValueError("max_percent must be >= min_percent")
        return self


class GradeBandOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    grade: str
    min_percent: float
    max_percent: float
    grade_point: Optional[float] = None
    description: Optional[str] = None


class GradeScaleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str
    description: Optional[str] = None
    is_default: bool
    bands: list[GradeBandOut] = Field(default_factory=list)
    is_active: bool
    created_at: datetime
    updated_at: datetime


class GradeScaleCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    code: str = Field(..., min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    is_default: bool = False
    bands: list[GradeBandIn] = Field(default_factory=list)


class GradeScaleUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=120)
    code: Optional[str] = Field(None, min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    is_default: Optional[bool] = None
    # When provided, replaces the full set of bands.
    bands: Optional[list[GradeBandIn]] = None
    is_active: Optional[bool] = None
