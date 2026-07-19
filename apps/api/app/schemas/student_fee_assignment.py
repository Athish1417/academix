"""Student fee assignment request/response schemas (with computed balances)."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.academics import StudentBrief
from app.schemas.fee_installment import FeeInstallmentIn, FeeInstallmentOut
from app.schemas.finance import (
    ConcessionBrief,
    FeeAssignmentStatus,
    FeeSourceModule,
    FeeStructureBrief,
)


class StudentFeeAssignmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    student_id: uuid.UUID
    student: Optional[StudentBrief] = None
    fee_structure_id: Optional[uuid.UUID] = None
    fee_structure: Optional[FeeStructureBrief] = None
    academic_year_id: Optional[uuid.UUID] = None
    concession_id: Optional[uuid.UUID] = None
    concession: Optional[ConcessionBrief] = None
    total_amount: float
    concession_amount: float
    net_amount: float
    status: FeeAssignmentStatus
    source_module: FeeSourceModule
    source_ref_id: Optional[uuid.UUID] = None
    notes: Optional[str] = None
    # Computed fields (populated by the service serialize helper).
    amount_paid: float = 0.0
    balance: float = 0.0
    fine: float = 0.0
    installments: list[FeeInstallmentOut] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


class StudentFeeAssignmentCreate(BaseModel):
    student_id: uuid.UUID
    fee_structure_id: Optional[uuid.UUID] = None
    academic_year_id: Optional[uuid.UUID] = None
    concession_id: Optional[uuid.UUID] = None
    # Optional override; when omitted it is derived from the fee structure.
    total_amount: Optional[float] = Field(None, ge=0)
    installments: Optional[list[FeeInstallmentIn]] = None


class StudentFeeAssignmentUpdate(BaseModel):
    status: Optional[FeeAssignmentStatus] = None
    concession_id: Optional[uuid.UUID] = None
    notes: Optional[str] = Field(None, max_length=500)
