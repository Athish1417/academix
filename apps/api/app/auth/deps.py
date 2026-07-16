"""FastAPI auth dependencies: current user, active user, permission gate, tenant."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ForbiddenException, UnauthorizedException
from app.core.security import ACCESS_TOKEN_TYPE, decode_token
from app.database.session import get_db
from app.models.user import User
from app.repositories.user_repo import UserRepository

# auto_error=False so we can raise our own envelope-shaped 401.
_bearer = HTTPBearer(auto_error=False)


async def get_current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer),
    db: AsyncSession = Depends(get_db),
) -> User:
    if credentials is None or not credentials.credentials:
        raise UnauthorizedException("Missing authentication token")

    payload = decode_token(credentials.credentials, expected_type=ACCESS_TOKEN_TYPE)
    subject = payload.get("sub")
    if not subject:
        raise UnauthorizedException("Invalid token payload")

    try:
        user_id = uuid.UUID(str(subject))
    except (ValueError, TypeError) as exc:
        raise UnauthorizedException("Invalid token subject") from exc

    user = await UserRepository(db).get(user_id)
    if user is None:
        raise UnauthorizedException("User not found")

    # Expose identity to middleware (audit) via request state.
    request.state.user_id = str(user.id)
    request.state.institution_id = str(user.institution_id)
    return user


async def get_current_active_user(
    user: User = Depends(get_current_user),
) -> User:
    if not user.is_active:
        raise UnauthorizedException("Account is inactive")
    return user


def get_tenant_id(user: User = Depends(get_current_active_user)) -> uuid.UUID:
    return user.institution_id


def require_permission(code: str):
    """Return a dependency that enforces a permission code (super admin bypasses)."""

    async def _dependency(
        user: User = Depends(get_current_active_user),
    ) -> User:
        if user.is_super_admin:
            return user
        if not user.has_permission(code):
            raise ForbiddenException(
                f"Missing required permission: {code}"
            )
        return user

    return _dependency
