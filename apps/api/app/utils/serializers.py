"""Model -> schema serializers that assemble contract-shaped responses."""
from __future__ import annotations

from app.models.role import Role
from app.models.user import User
from app.schemas.role import RoleOut
from app.schemas.user import RoleBrief, UserOut


def serialize_user(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        phone=user.phone,
        avatar_url=user.avatar_url,
        is_active=user.is_active,
        is_super_admin=user.is_super_admin,
        roles=[
            RoleBrief(id=r.id, name=r.name, label=r.label) for r in user.roles
        ],
        permissions=user.permission_codes,
        last_login_at=user.last_login_at,
        created_at=user.created_at,
        updated_at=user.updated_at,
    )


def serialize_role(role: Role, *, user_count: int = 0) -> RoleOut:
    return RoleOut(
        id=role.id,
        name=role.name,
        label=role.label,
        description=role.description,
        is_system=role.is_system,
        user_count=user_count,
        permissions=sorted(p.code for p in role.permissions),
        created_at=role.created_at,
        updated_at=role.updated_at,
    )
