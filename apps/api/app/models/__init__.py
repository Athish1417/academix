"""Import all models so their tables register on Base.metadata."""
from app.models.activity_history import ActivityHistory
from app.models.associations import role_permissions, user_roles
from app.models.audit_log import AuditLog
from app.models.institution import Institution
from app.models.permission import Permission
from app.models.refresh_token import RefreshToken
from app.models.role import Role
from app.models.user import User

__all__ = [
    "ActivityHistory",
    "AuditLog",
    "Institution",
    "Permission",
    "RefreshToken",
    "Role",
    "User",
    "role_permissions",
    "user_roles",
]
