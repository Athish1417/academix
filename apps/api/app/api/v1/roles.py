"""Role + permission + meta routes (permission-gated)."""
from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import get_current_active_user, require_permission
from app.core.config import settings
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.common import DataResponse, PaginatedResponse
from app.schemas.permission import PermissionOut
from app.schemas.role import RoleCreate, RoleOut, RoleUpdate
from app.services.role_service import RoleService
from app.utils.serializers import serialize_role

router = APIRouter(tags=["roles"])


# --------------------------------------------------------------------------- #
# Roles
# --------------------------------------------------------------------------- #
@router.get("/roles", response_model=PaginatedResponse[RoleOut])
async def list_roles(
    params: PageParams = Depends(),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("role:read")),
) -> dict:
    roles, total, counts = await RoleService(db).list_roles(
        institution_id=current_user.institution_id, params=params
    )
    return {
        "data": [
            serialize_role(r, user_count=counts.get(r.id, 0)) for r in roles
        ],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post("/roles", response_model=DataResponse[RoleOut], status_code=status.HTTP_201_CREATED)
async def create_role(
    payload: RoleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("role:create")),
) -> dict:
    role = await RoleService(db).create_role(
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": serialize_role(role, user_count=0)}


@router.get("/roles/{role_id}", response_model=DataResponse[RoleOut])
async def get_role(
    role_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("role:read")),
) -> dict:
    service = RoleService(db)
    role = await service.get_role(role_id, institution_id=current_user.institution_id)
    count = await service.get_user_count(role.id)
    return {"data": serialize_role(role, user_count=count)}


@router.patch("/roles/{role_id}", response_model=DataResponse[RoleOut])
async def update_role(
    role_id: uuid.UUID,
    payload: RoleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("role:update")),
) -> dict:
    service = RoleService(db)
    role = await service.update_role(
        role_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    count = await service.get_user_count(role.id)
    return {"data": serialize_role(role, user_count=count)}


@router.delete("/roles/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_role(
    role_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("role:delete")),
) -> Response:
    await RoleService(db).delete_role(
        role_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --------------------------------------------------------------------------- #
# Permissions
# --------------------------------------------------------------------------- #
@router.get("/permissions", response_model=DataResponse[list[PermissionOut]])
async def list_permissions(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("role:read")),
) -> dict:
    perms = await RoleService(db).list_permissions()
    return {"data": [PermissionOut.model_validate(p) for p in perms]}


# --------------------------------------------------------------------------- #
# Meta / enums (client bootstrap)
# --------------------------------------------------------------------------- #
@router.get("/meta/enums")
async def meta_enums(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> dict:
    service = RoleService(db)
    roles, _total, counts = await service.list_roles(
        institution_id=current_user.institution_id,
        params=_AllRolesParams(),
    )
    perms = await service.list_permissions()
    return {
        "data": {
            "roles": [
                serialize_role(r, user_count=counts.get(r.id, 0)).model_dump(mode="json")
                for r in roles
            ],
            "permissions": [
                PermissionOut.model_validate(p).model_dump(mode="json") for p in perms
            ],
        }
    }


@router.get("/meta/health")
async def meta_health(db: AsyncSession = Depends(get_db)) -> dict:
    from app.api.v1.health import _check_db

    return {"status": "ok", "version": settings.VERSION, "db": await _check_db(db)}


class _AllRolesParams(PageParams):
    """Page params variant that returns all roles for bootstrap."""

    def __init__(self) -> None:  # noqa: D401
        self.page = 1
        self.page_size = 100
        self.sort = "name"
        self.search = None
