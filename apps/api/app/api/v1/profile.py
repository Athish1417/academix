"""Self-service profile routes.

Any authenticated user may read and edit their OWN profile. These endpoints
operate strictly on the token's user — there is no id parameter and no way to
reach another user's record, so institution isolation is inherent.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import get_current_active_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.common import DataResponse
from app.schemas.user import ProfileUpdate, UserOut
from app.services.user_service import UserService
from app.utils.serializers import serialize_user

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("", response_model=DataResponse[UserOut])
async def get_profile(
    current_user: User = Depends(get_current_active_user),
) -> dict:
    return {"data": serialize_user(current_user)}


@router.patch("", response_model=DataResponse[UserOut])
async def update_profile(
    payload: ProfileUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> dict:
    user = await UserService(db).update_profile(
        current_user, payload, actor_id=current_user.id
    )
    return {"data": serialize_user(user)}
