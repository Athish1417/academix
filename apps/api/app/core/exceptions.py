"""Domain exceptions mapped to the standard error envelope.

Each subclass carries an HTTP status code and a machine-readable error `code`
matching the API contract (VALIDATION_ERROR, UNAUTHORIZED, FORBIDDEN,
NOT_FOUND, CONFLICT, RATE_LIMITED, INTERNAL).
"""
from __future__ import annotations

from typing import Any, Optional


class AppException(Exception):
    """Base application exception. Handlers turn this into an error envelope."""

    status_code: int = 500
    code: str = "INTERNAL"
    message: str = "Internal server error"

    def __init__(
        self,
        message: Optional[str] = None,
        *,
        details: Optional[list[dict[str, Any]]] = None,
        code: Optional[str] = None,
        status_code: Optional[int] = None,
    ) -> None:
        self.message = message or self.message
        self.details = details
        if code is not None:
            self.code = code
        if status_code is not None:
            self.status_code = status_code
        super().__init__(self.message)


class ValidationException(AppException):
    status_code = 422
    code = "VALIDATION_ERROR"
    message = "Validation failed"


class UnauthorizedException(AppException):
    status_code = 401
    code = "UNAUTHORIZED"
    message = "Not authenticated"


class ForbiddenException(AppException):
    status_code = 403
    code = "FORBIDDEN"
    message = "You do not have permission to perform this action"


class NotFoundException(AppException):
    status_code = 404
    code = "NOT_FOUND"
    message = "Resource not found"


class ConflictException(AppException):
    status_code = 409
    code = "CONFLICT"
    message = "Resource conflict"


class RateLimitedException(AppException):
    status_code = 429
    code = "RATE_LIMITED"
    message = "Too many requests"
