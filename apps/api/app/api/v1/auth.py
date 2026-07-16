"""Auth routes: login, refresh, logout, me."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import get_current_active_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.auth import LoginIn, LogoutIn, RefreshIn, TokenOut
from app.schemas.common import DataResponse
from app.schemas.user import UserOut
from app.services.auth_service import AuthService
from app.utils.serializers import serialize_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=DataResponse[TokenOut])
async def login(payload: LoginIn, db: AsyncSession = Depends(get_db)) -> dict:
    token = await AuthService(db).login(payload.email, payload.password)
    return {"data": token}


@router.post("/refresh", response_model=DataResponse[TokenOut])
async def refresh(payload: RefreshIn, db: AsyncSession = Depends(get_db)) -> dict:
    token = await AuthService(db).refresh(payload.refresh_token)
    return {"data": token}


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(payload: LogoutIn, db: AsyncSession = Depends(get_db)) -> Response:
    await AuthService(db).logout(payload.refresh_token)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/me", response_model=DataResponse[UserOut])
async def me(current_user: User = Depends(get_current_active_user)) -> dict:
    return {"data": serialize_user(current_user)}
