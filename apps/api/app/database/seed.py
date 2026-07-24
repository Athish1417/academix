"""Idempotent database seeder.

Creates (or updates in place, without duplicating):
  * all tables (dev convenience; use Alembic for real migrations)
  * the Phase-1 permission catalog
  * the demo institution "Academix Demo School"
  * the 16 system roles with their Phase-1 permissions
  * the seeded chairman / super admin (chairman@academix.dev / Academix@123)
  * demo logins for principal / teacher / student / parent, all in the demo
    institution (each <role>@academix.dev / Academix@123)

Run:  python -m app.database.seed
"""
from __future__ import annotations

import asyncio

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.logging import configure_logging, get_logger
from app.core.security import hash_password
from app.database.base import Base
from app.database.session import AsyncSessionLocal, engine
from app.models import (  # noqa: F401  (ensure all tables register)
    ActivityHistory,
    AuditLog,
    Institution,
    Permission,
    RefreshToken,
    Role,
    User,
)

logger = get_logger("academix.seed")

# --------------------------------------------------------------------------- #
# Phase 1 permission catalog: (resource, action, label)
# --------------------------------------------------------------------------- #
PERMISSION_CATALOG: list[tuple[str, str, str]] = [
    ("dashboard", "read", "View Dashboard"),
    ("user", "read", "View Users"),
    ("user", "create", "Create Users"),
    ("user", "update", "Update Users"),
    ("user", "delete", "Delete Users"),
    ("role", "read", "View Roles"),
    ("role", "create", "Create Roles"),
    ("role", "update", "Update Roles"),
    ("role", "delete", "Delete Roles"),
    ("setting", "read", "View Settings"),
    ("setting", "update", "Update Settings"),
    ("audit", "read", "View Audit Logs"),
]

# --------------------------------------------------------------------------- #
# Phase 2 academics: read/create/update/delete for each resource.
# --------------------------------------------------------------------------- #
_ACADEMIC_RESOURCES: list[tuple[str, str]] = [
    ("student", "Students"),
    ("teacher", "Teachers"),
    ("parent", "Parents"),
    ("admission", "Admissions"),
    ("department", "Departments"),
    ("program", "Programs"),
    ("course", "Courses"),
    ("subject", "Subjects"),
]
_ACTION_VERBS: dict[str, str] = {
    "read": "View",
    "create": "Create",
    "update": "Update",
    "delete": "Delete",
}
for _resource, _plural in _ACADEMIC_RESOURCES:
    for _action, _verb in _ACTION_VERBS.items():
        PERMISSION_CATALOG.append((_resource, _action, f"{_verb} {_plural}"))

# --------------------------------------------------------------------------- #
# Phase 3 academic operations: read/create/update/delete for each resource.
# --------------------------------------------------------------------------- #
_OPERATIONS_RESOURCES: list[tuple[str, str]] = [
    ("attendance", "Attendance"),
    ("timetable", "Timetable"),
    ("room", "Rooms"),
    ("section", "Sections"),
    ("exam", "Exams"),
    ("mark", "Marks"),
    ("calendar", "Academic Calendar"),
]
for _resource, _plural in _OPERATIONS_RESOURCES:
    for _action, _verb in _ACTION_VERBS.items():
        PERMISSION_CATALOG.append((_resource, _action, f"{_verb} {_plural}"))

# --------------------------------------------------------------------------- #
# Phase 4 administration & finance: read/create/update/delete per resource.
# --------------------------------------------------------------------------- #
_PHASE4_RESOURCES: list[tuple[str, str]] = [
    # Fees
    ("feecategory", "Fee Categories"),
    ("feestructure", "Fee Structures"),
    ("concession", "Concessions"),
    ("feeassignment", "Student Fees"),
    ("payment", "Fee Payments"),
    # Library
    ("bookcategory", "Book Categories"),
    ("author", "Authors"),
    ("publisher", "Publishers"),
    ("book", "Books"),
    ("bookissue", "Book Circulation"),
    # Hostel
    ("hostelbuilding", "Hostel Buildings"),
    ("hostelroom", "Hostel Rooms"),
    ("hostelallocation", "Hostel Allocations"),
    # Transport
    ("vehicle", "Vehicles"),
    ("driver", "Drivers"),
    ("route", "Routes"),
    ("transportassignment", "Transport Assignments"),
    # Inventory
    ("assetcategory", "Asset Categories"),
    ("vendor", "Vendors"),
    ("asset", "Assets"),
    ("assetallocation", "Asset Allocations"),
    ("assetmaintenance", "Asset Maintenance"),
]
for _resource, _plural in _PHASE4_RESOURCES:
    for _action, _verb in _ACTION_VERBS.items():
        PERMISSION_CATALOG.append((_resource, _action, f"{_verb} {_plural}"))

# --------------------------------------------------------------------------- #
# 16 system roles: name -> (label, description, [permission codes])
# chairman bypasses checks (is_super_admin) so it needs no explicit perms.
# --------------------------------------------------------------------------- #
ROLES: dict[str, tuple[str, str, list[str]]] = {
    "chairman": ("Chairman", "Governing head with full system access", []),
    "principal": (
        "Principal",
        "Institution principal",
        ["dashboard:read", "user:read", "role:read", "setting:read", "audit:read"],
    ),
    "vice_principal": (
        "Vice Principal",
        "Deputy principal supporting institution operations",
        ["dashboard:read", "user:read", "role:read", "setting:read", "audit:read"],
    ),
    "academic_dean": (
        "Academic Dean",
        "Senior academic administrator",
        [
            "dashboard:read",
            "user:read",
            "role:read",
            "setting:read",
            "audit:read",
        ],
    ),
    "hod": (
        "HOD",
        "Head of department",
        ["dashboard:read", "user:read"],
    ),
    "teacher": ("Teacher", "Teaching staff", ["dashboard:read"]),
    "class_teacher": (
        "Class Teacher",
        "Teacher responsible for a class/section",
        ["dashboard:read"],
    ),
    "student": ("Student", "Enrolled student", ["dashboard:read"]),
    "parent": ("Parent", "Student guardian", ["dashboard:read"]),
    "accountant": ("Accountant", "Finance staff", ["dashboard:read"]),
    "librarian": ("Librarian", "Library staff", ["dashboard:read"]),
    "hostel_warden": ("Hostel Warden", "Hostel management", ["dashboard:read"]),
    "transport_manager": (
        "Transport Manager",
        "Transport operations",
        ["dashboard:read"],
    ),
    "inventory_manager": (
        "Inventory Manager",
        "Assets & inventory management",
        ["dashboard:read"],
    ),
    "admission_officer": (
        "Admission Officer",
        "Admissions & student intake",
        ["dashboard:read"],
    ),
    "receptionist": (
        "Receptionist",
        "Front desk staff",
        ["dashboard:read", "user:read"],
    ),
}

# --------------------------------------------------------------------------- #
# Grant Phase 2 academics permissions to the relevant roles (additive).
# --------------------------------------------------------------------------- #
_ACADEMIC_READ: list[str] = [f"{res}:read" for res, _ in _ACADEMIC_RESOURCES]
_ACADEMIC_FULL: list[str] = [
    f"{res}:{action}" for res, _ in _ACADEMIC_RESOURCES for action in _ACTION_VERBS
]


def _grant_role(name: str, codes: list[str]) -> None:
    label, description, existing = ROLES[name]
    merged = list(dict.fromkeys([*existing, *codes]))
    ROLES[name] = (label, description, merged)


_grant_role("principal", _ACADEMIC_READ)
_grant_role("vice_principal", _ACADEMIC_READ)
_grant_role("academic_dean", _ACADEMIC_FULL)
_grant_role("hod", _ACADEMIC_READ)
_grant_role(
    "teacher",
    ["student:read", "course:read", "subject:read", "department:read", "program:read"],
)
# Class teacher = teacher academics baseline (extended with operations below).
_grant_role(
    "class_teacher",
    ["student:read", "course:read", "subject:read", "department:read", "program:read"],
)
_grant_role(
    "admission_officer",
    [
        "admission:read",
        "admission:create",
        "admission:update",
        "admission:delete",
        "student:read",
        "student:create",
        "parent:read",
        "parent:create",
    ],
)
_grant_role(
    "receptionist",
    [
        "admission:read",
        "admission:create",
        "admission:update",
        "student:read",
        "parent:read",
        "parent:create",
    ],
)

# --------------------------------------------------------------------------- #
# Phase 3 operations grants (additive).
# --------------------------------------------------------------------------- #
_OPERATIONS_READ: list[str] = [f"{res}:read" for res, _ in _OPERATIONS_RESOURCES]
_OPERATIONS_FULL: list[str] = [
    f"{res}:{action}" for res, _ in _OPERATIONS_RESOURCES for action in _ACTION_VERBS
]

_grant_role("principal", _OPERATIONS_READ)
_grant_role("vice_principal", _OPERATIONS_READ)
_grant_role("academic_dean", _OPERATIONS_FULL)
_grant_role("hod", _OPERATIONS_READ)
_TEACHER_OPERATIONS: list[str] = [
    "attendance:read",
    "attendance:create",
    "attendance:update",
    "mark:read",
    "mark:create",
    "mark:update",
    "timetable:read",
    "exam:read",
    "section:read",
    "room:read",
    "calendar:read",
]
_grant_role("teacher", _TEACHER_OPERATIONS)
# Class teacher additionally owns their section's attendance/marks (same verbs).
_grant_role("class_teacher", _TEACHER_OPERATIONS)
_grant_role("receptionist", ["calendar:read", "timetable:read"])
# Principal manages the academic calendar & academic years (create/update/delete).
_grant_role("principal", ["calendar:create", "calendar:update", "calendar:delete"])

# --------------------------------------------------------------------------- #
# Phase 4 administration & finance grants (additive).
# --------------------------------------------------------------------------- #
_PHASE4_READ: list[str] = [f"{res}:read" for res, _ in _PHASE4_RESOURCES]
_PHASE4_FULL: list[str] = [
    f"{res}:{action}" for res, _ in _PHASE4_RESOURCES for action in _ACTION_VERBS
]


def _full(resources: list[str]) -> list[str]:
    return [f"{res}:{action}" for res in resources for action in _ACTION_VERBS]


_FEE_RESOURCES = ["feecategory", "feestructure", "concession", "feeassignment", "payment"]
_LIBRARY_RESOURCES = ["bookcategory", "author", "publisher", "book", "bookissue"]
_HOSTEL_RESOURCES = ["hostelbuilding", "hostelroom", "hostelallocation"]
_TRANSPORT_RESOURCES = ["vehicle", "driver", "route", "transportassignment"]
_INVENTORY_RESOURCES = ["assetcategory", "vendor", "asset", "assetallocation", "assetmaintenance"]

_grant_role("principal", _PHASE4_READ)
_grant_role("academic_dean", _PHASE4_READ)
_grant_role("accountant", _full(_FEE_RESOURCES))
_grant_role("librarian", _full(_LIBRARY_RESOURCES))
_grant_role(
    "hostel_warden", _full(_HOSTEL_RESOURCES) + ["feeassignment:read", "payment:read"]
)
_grant_role(
    "transport_manager",
    _full(_TRANSPORT_RESOURCES) + ["feeassignment:read", "payment:read"],
)
_grant_role("inventory_manager", _full(_INVENTORY_RESOURCES))


async def _seed_permissions(db: AsyncSession) -> dict[str, Permission]:
    existing = {
        p.code: p for p in (await db.execute(select(Permission))).scalars().all()
    }
    for resource, action, label in PERMISSION_CATALOG:
        code = f"{resource}:{action}"
        perm = existing.get(code)
        if perm is None:
            perm = Permission(code=code, resource=resource, action=action, label=label)
            db.add(perm)
            existing[code] = perm
        else:
            perm.label = label  # keep labels fresh
    await db.flush()
    return existing


async def _seed_institution(db: AsyncSession) -> Institution:
    inst = (
        await db.execute(
            select(Institution).where(Institution.name == settings.SEED_INSTITUTION_NAME)
        )
    ).scalar_one_or_none()
    if inst is None:
        inst = Institution(
            name=settings.SEED_INSTITUTION_NAME,
            slug="academix-demo",
            code="DEMO",
        )
        db.add(inst)
    # Refresh institution profile fields (idempotent).
    inst.email = "info@academix.dev"
    inst.official_email = "office@academix.dev"
    inst.phone = "+1-555-0100"
    inst.website = "https://academix.dev"
    inst.address = "1 Campus Drive, Demo City"
    inst.status = "active"
    await db.flush()
    return inst


async def _seed_roles(
    db: AsyncSession, institution: Institution, perms: dict[str, Permission]
) -> dict[str, Role]:
    existing = {
        r.name: r
        for r in (
            await db.execute(
                select(Role).where(Role.institution_id == institution.id)
            )
        )
        .scalars()
        .unique()
        .all()
    }
    result: dict[str, Role] = {}
    for name, (label, description, perm_codes) in ROLES.items():
        role = existing.get(name)
        wanted = [perms[c] for c in perm_codes if c in perms]
        if role is None:
            role = Role(
                name=name,
                label=label,
                description=description,
                is_system=True,
                institution_id=institution.id,
            )
            role.permissions = wanted
            db.add(role)
        else:
            role.label = label
            role.description = description
            role.is_system = True
            role.permissions = wanted  # additive/refresh to current catalog
        result[name] = role
    await db.flush()
    return result


async def _seed_super_admin(
    db: AsyncSession, institution: Institution, roles: dict[str, Role]
) -> User:
    user = (
        await db.execute(
            select(User).where(
                User.institution_id == institution.id,
                User.email == settings.SEED_SUPERADMIN_EMAIL,
            )
        )
    ).scalar_one_or_none()
    chairman_role = roles["chairman"]
    if user is None:
        user = User(
            email=settings.SEED_SUPERADMIN_EMAIL,
            full_name="School Chairman",
            first_name="School",
            last_name="Chairman",
            hashed_password=hash_password(settings.SEED_SUPERADMIN_PASSWORD),
            institution_id=institution.id,
        )
        user.roles = [chairman_role]
        db.add(user)
    else:
        user.first_name = user.first_name or "School"
        user.last_name = user.last_name or "Chairman"
        if not user.roles:
            user.roles = [chairman_role]
    # Idempotent profile refresh.
    user.is_super_admin = True
    user.is_active = True
    user.status = "active"
    user.email_verified = True
    user.official_email = settings.SEED_SUPERADMIN_EMAIL
    user.employee_id = "EMP-0001"
    user.role_id = chairman_role.id
    await db.flush()
    return user


# --------------------------------------------------------------------------- #
# Demo users for the five headline roles, all in the demo institution.
# (login, first, last, role, employee_id, student_registration_number)
# --------------------------------------------------------------------------- #
_DEMO_USERS: list[tuple[str, str, str, str, str | None, str | None]] = [
    ("principal@academix.dev", "Priya", "Nair", "principal", "EMP-1001", None),
    ("teacher@academix.dev", "Tanvi", "Rao", "teacher", "EMP-2001", None),
    ("student@academix.dev", "Sam", "Verma", "student", None, "REG-3001"),
    ("parent@academix.dev", "Pooja", "Verma", "parent", None, None),
]


async def _seed_demo_users(
    db: AsyncSession, institution: Institution, roles: dict[str, Role]
) -> None:
    """Upsert one demo login per headline role, all linked to the institution."""
    for email, first, last, role_name, emp_id, reg_no in _DEMO_USERS:
        role = roles.get(role_name)
        if role is None:
            continue
        user = (
            await db.execute(
                select(User).where(
                    User.institution_id == institution.id, User.email == email
                )
            )
        ).scalar_one_or_none()
        if user is None:
            user = User(
                email=email,
                hashed_password=hash_password(settings.SEED_DEMO_PASSWORD),
                institution_id=institution.id,
            )
            db.add(user)
        user.first_name = first
        user.last_name = last
        user.full_name = f"{first} {last}"
        user.official_email = email
        user.employee_id = emp_id
        user.student_registration_number = reg_no
        user.status = "active"
        user.is_active = True
        user.email_verified = True
        user.is_super_admin = False
        user.roles = [role]
        user.role_id = role.id
    await db.flush()


async def create_all_tables() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def run_seed(create_tables: bool = True) -> None:
    if create_tables:
        await create_all_tables()
    async with AsyncSessionLocal() as db:
        perms = await _seed_permissions(db)
        institution = await _seed_institution(db)
        roles = await _seed_roles(db, institution, perms)
        await _seed_super_admin(db, institution, roles)
        await _seed_demo_users(db, institution, roles)
        await db.commit()
    logger.info(
        "Seed complete: %d permissions, %d roles, institution=%r, super admin=%r",
        len(PERMISSION_CATALOG),
        len(ROLES),
        settings.SEED_INSTITUTION_NAME,
        settings.SEED_SUPERADMIN_EMAIL,
    )


async def _main() -> None:
    configure_logging()
    await run_seed()
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(_main())
