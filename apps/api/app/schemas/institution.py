"""Institution request/response schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict


class InstitutionStatus(str, Enum):
    active = "active"
    inactive = "inactive"
    suspended = "suspended"


class InstitutionBrief(BaseModel):
    """Compact institution reference embedded on the login/`/me` response."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: Optional[str] = None
    logo: Optional[str] = None


class InstitutionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: Optional[str] = None
    official_email: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    address: Optional[str] = None
    logo: Optional[str] = None
    status: InstitutionStatus = InstitutionStatus.active
    created_at: datetime
    updated_at: datetime
