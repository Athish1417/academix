"""Fee category request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.finance import FeeCategoryType


class FeeCategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str
    description: Optional[str] = None
    category_type: FeeCategoryType
    is_active: bool
    created_at: datetime
    updated_at: datetime


class FeeCategoryCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    code: str = Field(..., min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    category_type: FeeCategoryType = FeeCategoryType.other


class FeeCategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=160)
    code: Optional[str] = Field(None, min_length=1, max_length=40)
    description: Optional[str] = Field(None, max_length=500)
    category_type: Optional[FeeCategoryType] = None
    is_active: Optional[bool] = None
