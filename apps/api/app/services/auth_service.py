"""Authentication business logic: login, refresh, logout, current user."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.tokens import (
    issue_refresh_token,
    revoke_refresh_token,
    rotate_refresh_token,
)
from app.core.config import settings
from app.core.exceptions import UnauthorizedException
from app.core.security import create_access_token, verify_password
from app.models.user import User
from app.repositories.user_repo import UserRepository
from app.schemas.auth import TokenOut
from app.utils.serializers import serialize_user


class AuthService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.users = UserRepository(db)

    async def _build_token_response(self, user: User, refresh_token: str) -> TokenOut:
        access = create_access_token(
            subject=str(user.id),
            institution_id=str(user.institution_id),
            is_super_admin=user.is_super_admin,
        )
        return TokenOut(
            access_token=access,
            refresh_token=refresh_token,
            token_type="bearer",
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            user=serialize_user(user),
        )

    async def login(self, email: str, password: str) -> TokenOut:
        user = await self.users.get_by_email_global(email)
        # Constant-ish response: same error whether user missing or bad password.
        if user is None or not verify_password(password, user.hashed_password):
            raise UnauthorizedException("Invalid email or password")
        if not user.is_active or user.status != "active":
            raise UnauthorizedException("Account is inactive")

        # --------------------------------------------------------------- #
        # Email OTP integration point (future second factor).
        #
        # OTP is intentionally NOT implemented yet. When `settings.OTP_ENABLED`
        # is turned on, this is the single place the flow branches: instead of
        # issuing tokens here, `login()` will return an "OTP required" challenge
        # and a new `verify_otp(email, code)` method (backed by an OtpService)
        # will complete the exchange below. Password verification above stays
        # exactly as-is; only the post-verification step changes.
        # --------------------------------------------------------------- #
        await self._require_second_factor(user)

        user.last_login_at = datetime.now(timezone.utc)
        await self.db.flush()

        refresh_token = await issue_refresh_token(self.db, user.id)
        return await self._build_token_response(user, refresh_token)

    async def _require_second_factor(self, user: User) -> None:
        """Hook for a future Email OTP second factor.

        No-op while `settings.OTP_ENABLED` is False (the current default), so
        email/password login is unchanged. Plug the OTP challenge/verification
        in here (or short-circuit `login()`) when the feature is built.
        """
        if not settings.OTP_ENABLED:
            return
        # OTP not implemented yet — fail closed rather than silently skipping
        # the second factor if the flag is ever enabled prematurely.
        raise UnauthorizedException("Email OTP is enabled but not yet implemented")

    async def refresh(self, refresh_token: str) -> TokenOut:
        user_id, new_refresh = await rotate_refresh_token(self.db, refresh_token)
        user = await self.users.get(user_id)
        if user is None or not user.is_active:
            raise UnauthorizedException("User no longer active")
        return await self._build_token_response(user, new_refresh)

    async def logout(self, refresh_token: str) -> None:
        await revoke_refresh_token(self.db, refresh_token)

    async def get_me(self, user_id: uuid.UUID) -> User:
        user = await self.users.get(user_id)
        if user is None:
            raise UnauthorizedException("User not found")
        return user
