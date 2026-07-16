"""Refresh-token lifecycle: issue, rotate, revoke, and reuse detection.

Tokens are stored only as SHA-256 hashes. Rotation revokes the presented
token and links it to its successor via `replaced_by`. If a token that is
already revoked is presented again, that is treated as reuse and the entire
active token family for the user is revoked.
"""
from __future__ import annotations

import hashlib
import uuid
from datetime import datetime, timezone

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import UnauthorizedException
from app.core.security import (
    REFRESH_TOKEN_TYPE,
    create_refresh_token,
    decode_token,
    refresh_token_expiry,
)
from app.database.session import AsyncSessionLocal
from app.models.refresh_token import RefreshToken


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _now() -> datetime:
    return datetime.now(timezone.utc)


async def issue_refresh_token(db: AsyncSession, user_id: uuid.UUID) -> str:
    token, _jti = create_refresh_token(subject=str(user_id))
    record = RefreshToken(
        token_hash=hash_token(token),
        user_id=user_id,
        expires_at=refresh_token_expiry(),
    )
    db.add(record)
    await db.flush()
    return token


async def _revoke_family(user_id: uuid.UUID) -> None:
    """Revoke every active refresh token for a user, committed independently.

    Runs in its own session so the revocation survives even though the caller
    raises (which rolls back the request-scoped transaction) on reuse.
    """
    async with AsyncSessionLocal() as session:
        await session.execute(
            update(RefreshToken)
            .where(RefreshToken.user_id == user_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=_now())
        )
        await session.commit()


async def rotate_refresh_token(
    db: AsyncSession, token: str
) -> tuple[uuid.UUID, str]:
    """Validate + rotate a refresh token. Returns (user_id, new_refresh_token)."""
    payload = decode_token(token, expected_type=REFRESH_TOKEN_TYPE)
    subject = payload.get("sub")
    if not subject:
        raise UnauthorizedException("Invalid refresh token")

    token_hash = hash_token(token)
    record = (
        await db.execute(
            select(RefreshToken).where(RefreshToken.token_hash == token_hash)
        )
    ).scalar_one_or_none()

    if record is None:
        raise UnauthorizedException("Invalid refresh token")

    # Reuse detection: a revoked token presented again -> nuke the family.
    if record.revoked_at is not None:
        await _revoke_family(record.user_id)
        raise UnauthorizedException("Refresh token has been revoked")

    expires_at = record.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < _now():
        raise UnauthorizedException("Refresh token expired")

    # Issue successor and mark the old one rotated.
    new_token, _jti = create_refresh_token(subject=str(record.user_id))
    successor = RefreshToken(
        token_hash=hash_token(new_token),
        user_id=record.user_id,
        expires_at=refresh_token_expiry(),
    )
    db.add(successor)
    await db.flush()

    record.revoked_at = _now()
    record.replaced_by = successor.id
    await db.flush()

    return record.user_id, new_token


async def revoke_refresh_token(db: AsyncSession, token: str) -> None:
    """Revoke a single refresh token (logout). Idempotent / best-effort."""
    token_hash = hash_token(token)
    record = (
        await db.execute(
            select(RefreshToken).where(RefreshToken.token_hash == token_hash)
        )
    ).scalar_one_or_none()
    if record is not None and record.revoked_at is None:
        record.revoked_at = _now()
        await db.flush()
