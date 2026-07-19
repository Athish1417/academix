"""Fee payment request/response schemas + receipt DTO."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.academics import StudentBrief
from app.schemas.finance import PaymentMethod, PaymentStatus


class FeePaymentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    student_fee_assignment_id: uuid.UUID
    installment_id: Optional[uuid.UUID] = None
    amount: float
    payment_date: Optional[date] = None
    method: PaymentMethod
    reference: Optional[str] = None
    receipt_number: str
    status: PaymentStatus
    notes: Optional[str] = None
    # Optional context (populated when available).
    student: Optional[StudentBrief] = None
    created_at: datetime
    updated_at: datetime


class FeePaymentCreate(BaseModel):
    student_fee_assignment_id: uuid.UUID
    installment_id: Optional[uuid.UUID] = None
    amount: float = Field(..., gt=0)
    payment_date: Optional[date] = None
    method: PaymentMethod = PaymentMethod.cash
    reference: Optional[str] = Field(None, max_length=120)
    notes: Optional[str] = Field(None, max_length=500)


class ReceiptOut(BaseModel):
    receipt_number: str
    payment_date: Optional[date] = None
    amount: float
    method: PaymentMethod
    student_name: str
    student_admission_number: str
    assignment_net: float
    assignment_paid: float
    assignment_balance: float
    notes: Optional[str] = None
