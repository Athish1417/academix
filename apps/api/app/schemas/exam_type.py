"""Exam type request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class ExamTypeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str
    description: Optional[str] = None
    weightage: Optional[float] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ExamTypeCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    code: str = Field(..., min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    weightage: Optional[float] = Field(None, ge=0, le=100)


class ExamTypeUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=120)
    code: Optional[str] = Field(None, min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    weightage: Optional[float] = Field(None, ge=0, le=100)
    is_active: Optional[bool] = None
