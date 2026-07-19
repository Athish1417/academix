"""Fee installment request/response schemas."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.finance import InstallmentStatus


class FeeInstallmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    student_fee_assignment_id: uuid.UUID
    label: Optional[str] = None
    due_date: Optional[date] = None
    amount: float
    status: InstallmentStatus
    created_at: datetime
    updated_at: datetime


class FeeInstallmentIn(BaseModel):
    label: Optional[str] = Field(None, max_length=120)
    due_date: Optional[date] = None
    amount: float = Field(..., ge=0)


class FeeInstallmentCreate(FeeInstallmentIn):
    pass


class FeeInstallmentUpdate(BaseModel):
    label: Optional[str] = Field(None, max_length=120)
    due_date: Optional[date] = None
    amount: Optional[float] = Field(None, ge=0)
    status: Optional[InstallmentStatus] = None
