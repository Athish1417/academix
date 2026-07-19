"""Shared enums and brief DTOs for the Phase 4 finance (fee) domain."""
from __future__ import annotations

import uuid
from enum import Enum

from pydantic import BaseModel, ConfigDict


class FeeCategoryType(str, Enum):
    tuition = "tuition"
    hostel = "hostel"
    transport = "transport"
    exam = "exam"
    other = "other"


class ConcessionType(str, Enum):
    percentage = "percentage"
    fixed = "fixed"


class FeeAssignmentStatus(str, Enum):
    pending = "pending"
    partial = "partial"
    paid = "paid"
    overdue = "overdue"
    cancelled = "cancelled"


class InstallmentStatus(str, Enum):
    unpaid = "unpaid"
    partial = "partial"
    paid = "paid"
    overdue = "overdue"


class PaymentMethod(str, Enum):
    cash = "cash"
    card = "card"
    bank = "bank"
    online = "online"
    cheque = "cheque"


class PaymentStatus(str, Enum):
    completed = "completed"
    pending = "pending"
    refunded = "refunded"


class FeeSourceModule(str, Enum):
    academic = "academic"
    hostel = "hostel"
    transport = "transport"


class FeeCategoryBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str


class FeeStructureBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str


class ConcessionBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str
    concession_type: ConcessionType
    value: float


__all__ = [
    "FeeCategoryType",
    "ConcessionType",
    "FeeAssignmentStatus",
    "InstallmentStatus",
    "PaymentMethod",
    "PaymentStatus",
    "FeeSourceModule",
    "FeeCategoryBrief",
    "FeeStructureBrief",
    "ConcessionBrief",
]
