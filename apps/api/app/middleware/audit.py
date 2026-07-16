"""Audit middleware: records mutating requests into audit_logs.

Runs after the route handler. Identity (user_id / institution_id) is read from
request.state, which the auth dependency populates. Writes use a fresh session
so they are independent of the request's transaction.
"""
from __future__ import annotations

import uuid
from typing import Optional

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.core.logging import get_logger
from app.database.session import AsyncSessionLocal
from app.models.audit_log import AuditLog

logger = get_logger("academix.audit")

_MUTATING = {"POST", "PUT", "PATCH", "DELETE"}
_METHOD_ACTION = {
    "POST": "create",
    "PUT": "update",
    "PATCH": "update",
    "DELETE": "delete",
}


def _resource_from_path(path: str) -> tuple[str, Optional[str]]:
    """Derive (resource, resource_id) from an /api/v1/<resource>/<id?> path."""
    parts = [p for p in path.split("/") if p]
    # drop api / v1 prefix segments
    if parts[:2] == ["api", "v1"]:
        parts = parts[2:]
    resource = parts[0] if parts else "unknown"
    resource_id = parts[1] if len(parts) > 1 else None
    return resource, resource_id


def _as_uuid(value: Optional[str]) -> Optional[uuid.UUID]:
    if not value:
        return None
    try:
        return uuid.UUID(value)
    except (ValueError, TypeError):
        return None


class AuditMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)

        if request.method not in _MUTATING or response.status_code >= 400:
            return response

        # Skip auth endpoints (login/refresh/logout are not domain mutations).
        path = request.url.path
        if "/auth/" in path:
            return response

        user_id = _as_uuid(getattr(request.state, "user_id", None))
        institution_id = _as_uuid(getattr(request.state, "institution_id", None))
        request_id = getattr(request.state, "request_id", None)
        resource, resource_id = _resource_from_path(path)
        client_ip = request.client.host if request.client else None

        try:
            async with AsyncSessionLocal() as session:
                session.add(
                    AuditLog(
                        institution_id=institution_id,
                        user_id=user_id,
                        action=_METHOD_ACTION.get(request.method, request.method.lower()),
                        resource=resource,
                        resource_id=resource_id,
                        method=request.method,
                        path=path,
                        status_code=response.status_code,
                        ip=client_ip,
                        request_id=request_id,
                    )
                )
                await session.commit()
        except Exception as exc:  # never break the response over an audit failure
            logger.warning("Failed to write audit log: %s", exc)

        return response
