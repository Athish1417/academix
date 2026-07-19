"""Shared enums and brief DTOs for the Phase 4 hostel + transport domains."""
from __future__ import annotations

import uuid
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict


# ----- Hostel ----- #
class HostelGender(str, Enum):
    boys = "boys"
    girls = "girls"
    co_ed = "co_ed"


class BedStatus(str, Enum):
    available = "available"
    occupied = "occupied"


class HostelAllocationStatus(str, Enum):
    active = "active"
    vacated = "vacated"


# ----- Transport ----- #
class VehicleStatus(str, Enum):
    active = "active"
    maintenance = "maintenance"
    inactive = "inactive"


class DriverStatus(str, Enum):
    active = "active"
    inactive = "inactive"


class TransportAssignmentStatus(str, Enum):
    active = "active"
    cancelled = "cancelled"


# ----- Briefs ----- #
class HostelBuildingBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str


class HostelRoomBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    room_number: str


class HostelBedBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    bed_number: str
    status: BedStatus


class VehicleBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    registration_number: str


class DriverBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str


class RouteBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str


class RouteStopBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    sequence: int


__all__ = [
    "HostelGender",
    "BedStatus",
    "HostelAllocationStatus",
    "VehicleStatus",
    "DriverStatus",
    "TransportAssignmentStatus",
    "HostelBuildingBrief",
    "HostelRoomBrief",
    "HostelBedBrief",
    "VehicleBrief",
    "DriverBrief",
    "RouteBrief",
    "RouteStopBrief",
]
