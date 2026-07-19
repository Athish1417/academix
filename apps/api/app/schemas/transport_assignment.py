"""Transport assignment request/response schemas."""
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.academics import StudentBrief
from app.schemas.facilities import (
    RouteBrief,
    RouteStopBrief,
    TransportAssignmentStatus,
)


class TransportAssignmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    student_id: uuid.UUID
    student: Optional[StudentBrief] = None
    route_id: uuid.UUID
    route: Optional[RouteBrief] = None
    route_stop_id: Optional[uuid.UUID] = None
    route_stop: Optional[RouteStopBrief] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: TransportAssignmentStatus
    fee_amount: float
    is_active: bool
    created_at: datetime
    updated_at: datetime


class AssignmentCreate(BaseModel):
    student_id: uuid.UUID
    route_id: uuid.UUID
    route_stop_id: Optional[uuid.UUID] = None
    start_date: Optional[date] = None
    fee_amount: Optional[float] = Field(None, ge=0)


class CancelIn(BaseModel):
    end_date: Optional[date] = None
