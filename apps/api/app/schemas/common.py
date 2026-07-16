"""Shared response envelopes and error schemas (per API_CONTRACT.md)."""
from __future__ import annotations

from typing import Any, Generic, Optional, TypeVar

from pydantic import BaseModel

from app.core.pagination import Meta

T = TypeVar("T")


class DataResponse(BaseModel, Generic[T]):
    """`{ "data": ... }` single-resource envelope."""

    data: T


class PaginatedResponse(BaseModel, Generic[T]):
    """`{ "data": [...], "meta": {...} }` collection envelope."""

    data: list[T]
    meta: Meta


class ErrorDetail(BaseModel):
    field: Optional[str] = None
    message: str


class ErrorBody(BaseModel):
    code: str
    message: str
    details: Optional[list[ErrorDetail]] = None
    request_id: Optional[str] = None


class ErrorOut(BaseModel):
    """`{ "error": {...} }` envelope."""

    error: ErrorBody


class MessageOut(BaseModel):
    message: str


def error_envelope(
    code: str,
    message: str,
    *,
    details: Optional[list[dict[str, Any]]] = None,
    request_id: Optional[str] = None,
) -> dict[str, Any]:
    return {
        "error": {
            "code": code,
            "message": message,
            "details": details,
            "request_id": request_id,
        }
    }
