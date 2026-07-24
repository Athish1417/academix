"""User management extensions: profile fields, lifecycle, self-service, isolation."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient

from app.core.config import settings


async def _get_role_id(client: AsyncClient, headers: dict, name: str) -> str:
    resp = await client.get("/api/v1/roles?page_size=100", headers=headers)
    assert resp.status_code == 200, resp.text
    for role in resp.json()["data"]:
        if role["name"] == name:
            return role["id"]
    raise AssertionError(f"role {name} not found")


async def _create_user(client: AsyncClient, headers: dict, **overrides) -> dict:
    teacher_role = await _get_role_id(client, headers, "teacher")
    payload = {
        "email": f"u_{uuid.uuid4().hex[:8]}@school.edu",
        "first_name": "Meera",
        "last_name": "Iyer",
        "password": "Password123",
        "role_ids": [teacher_role],
        "is_active": True,
        **overrides,
    }
    resp = await client.post("/api/v1/users", headers=headers, json=payload)
    assert resp.status_code == 201, resp.text
    return resp.json()["data"]


@pytest.mark.asyncio
async def test_create_user_with_profile_fields(
    client: AsyncClient, auth_headers: dict
) -> None:
    suffix = uuid.uuid4().hex[:5]
    dept = await client.post(
        "/api/v1/departments",
        headers=auth_headers,
        json={"name": f"Science {suffix}", "code": f"SCI{suffix}"},
    )
    assert dept.status_code == 201, dept.text
    dept_id = dept.json()["data"]["id"]

    user = await _create_user(
        client,
        auth_headers,
        gender="female",
        date_of_birth="1990-05-04",
        address="12 Oak Street",
        employee_id=f"EMP{uuid.uuid4().hex[:6]}",
        department_id=dept_id,
    )
    assert user["gender"] == "female"
    assert user["date_of_birth"] == "1990-05-04"
    assert user["address"] == "12 Oak Street"
    assert user["full_name"] == "Meera Iyer"
    assert user["department_id"] == dept_id
    assert user["department"]["id"] == dept_id
    assert user["role"]["name"] == "teacher"


@pytest.mark.asyncio
async def test_invalid_department_rejected(
    client: AsyncClient, auth_headers: dict
) -> None:
    resp_role = await _get_role_id(client, auth_headers, "teacher")
    resp = await client.post(
        "/api/v1/users",
        headers=auth_headers,
        json={
            "email": f"bad_{uuid.uuid4().hex[:8]}@school.edu",
            "first_name": "X",
            "last_name": "Y",
            "password": "Password123",
            "role_ids": [resp_role],
            "department_id": str(uuid.uuid4()),
        },
    )
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "VALIDATION_ERROR"


@pytest.mark.asyncio
async def test_activate_deactivate_cycle(
    client: AsyncClient, auth_headers: dict
) -> None:
    email = f"cycle_{uuid.uuid4().hex[:8]}@school.edu"
    user = await _create_user(client, auth_headers, email=email, password="Password123")
    uid = user["id"]

    # Deactivate -> status inactive, login blocked.
    deact = await client.post(f"/api/v1/users/{uid}/deactivate", headers=auth_headers)
    assert deact.status_code == 200, deact.text
    assert deact.json()["data"]["status"] == "inactive"
    assert deact.json()["data"]["is_active"] is False

    blocked = await client.post(
        "/api/v1/auth/login", json={"email": email, "password": "Password123"}
    )
    assert blocked.status_code == 401

    # Activate -> status active, login works again.
    act = await client.post(f"/api/v1/users/{uid}/activate", headers=auth_headers)
    assert act.status_code == 200
    assert act.json()["data"]["status"] == "active"
    assert act.json()["data"]["is_active"] is True

    ok = await client.post(
        "/api/v1/auth/login", json={"email": email, "password": "Password123"}
    )
    assert ok.status_code == 200


@pytest.mark.asyncio
async def test_cannot_deactivate_self(client: AsyncClient, auth_headers: dict) -> None:
    me = await client.get("/api/v1/auth/me", headers=auth_headers)
    my_id = me.json()["data"]["id"]
    resp = await client.post(f"/api/v1/users/{my_id}/deactivate", headers=auth_headers)
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "CONFLICT"


@pytest.mark.asyncio
async def test_soft_delete_then_restore(
    client: AsyncClient, auth_headers: dict
) -> None:
    user = await _create_user(client, auth_headers)
    uid = user["id"]

    delete = await client.delete(f"/api/v1/users/{uid}", headers=auth_headers)
    assert delete.status_code == 204
    gone = await client.get(f"/api/v1/users/{uid}", headers=auth_headers)
    assert gone.status_code == 404

    restore = await client.post(f"/api/v1/users/{uid}/restore", headers=auth_headers)
    assert restore.status_code == 200, restore.text
    assert restore.json()["data"]["is_active"] is True
    assert restore.json()["data"]["status"] == "active"

    back = await client.get(f"/api/v1/users/{uid}", headers=auth_headers)
    assert back.status_code == 200

    # Restoring a non-deleted user is a conflict.
    again = await client.post(f"/api/v1/users/{uid}/restore", headers=auth_headers)
    assert again.status_code == 409


@pytest.mark.asyncio
async def test_profile_self_service(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    # A low-priv (teacher) user can read + edit their own profile.
    me = await client.get("/api/v1/profile", headers=low_priv_headers)
    assert me.status_code == 200, me.text
    before = me.json()["data"]
    assert "dashboard:read" in before["permissions"]

    patch = await client.patch(
        "/api/v1/profile",
        headers=low_priv_headers,
        json={"first_name": "Renamed", "phone": "+15559999", "address": "New Addr"},
    )
    assert patch.status_code == 200, patch.text
    after = patch.json()["data"]
    assert after["first_name"] == "Renamed"
    assert after["phone"] == "+15559999"
    assert after["address"] == "New Addr"
    # Self-service must NOT change privileges or identity.
    assert after["permissions"] == before["permissions"]
    assert after["email"] == before["email"]
    assert after["status"] == before["status"]


@pytest.mark.asyncio
async def test_profile_rejects_privilege_fields(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    # Unknown/privileged fields are ignored by the ProfileUpdate schema.
    resp = await client.patch(
        "/api/v1/profile",
        headers=low_priv_headers,
        json={"status": "suspended", "role_ids": [str(uuid.uuid4())]},
    )
    assert resp.status_code == 200
    assert resp.json()["data"]["status"] == "active"


@pytest.mark.asyncio
async def test_list_filter_by_department(
    client: AsyncClient, auth_headers: dict
) -> None:
    suffix = uuid.uuid4().hex[:5]
    dept = await client.post(
        "/api/v1/departments",
        headers=auth_headers,
        json={"name": f"Arts {suffix}", "code": f"ART{suffix}"},
    )
    assert dept.status_code == 201, dept.text
    dept_id = dept.json()["data"]["id"]
    tagged = await _create_user(client, auth_headers, department_id=dept_id)

    resp = await client.get(
        f"/api/v1/users?department_id={dept_id}", headers=auth_headers
    )
    assert resp.status_code == 200, resp.text
    ids = {u["id"] for u in resp.json()["data"]}
    assert tagged["id"] in ids
    assert all(u["department_id"] == dept_id for u in resp.json()["data"])


@pytest.mark.asyncio
async def test_list_deleted_users_and_restore_flow(
    client: AsyncClient, auth_headers: dict
) -> None:
    user = await _create_user(client, auth_headers)
    uid = user["id"]
    await client.delete(f"/api/v1/users/{uid}", headers=auth_headers)

    # Default listing hides the deleted user...
    active_list = await client.get("/api/v1/users?page_size=100", headers=auth_headers)
    assert uid not in {u["id"] for u in active_list.json()["data"]}

    # ...but the deleted listing surfaces it for restore.
    deleted_list = await client.get(
        "/api/v1/users?deleted=true&page_size=100", headers=auth_headers
    )
    assert deleted_list.status_code == 200, deleted_list.text
    assert uid in {u["id"] for u in deleted_list.json()["data"]}


@pytest.mark.asyncio
async def test_institution_isolation_on_user_fetch(
    client: AsyncClient, auth_headers: dict
) -> None:
    """A user from another institution must be invisible (404), not accessible."""
    from app.core.security import hash_password
    from app.database.session import AsyncSessionLocal
    from app.models.institution import Institution
    from app.models.user import User

    async with AsyncSessionLocal() as db:
        other_inst = Institution(
            name=f"Other School {uuid.uuid4().hex[:6]}",
            code="OTH",
            status="active",
        )
        db.add(other_inst)
        await db.flush()
        other_user = User(
            email=f"outsider_{uuid.uuid4().hex[:8]}@other.edu",
            full_name="Out Sider",
            hashed_password=hash_password("Password123"),
            institution_id=other_inst.id,
            status="active",
            is_active=True,
        )
        db.add(other_user)
        await db.commit()
        other_user_id = str(other_user.id)

    # Chairman belongs to the demo institution -> cannot see the other tenant's user.
    resp = await client.get(f"/api/v1/users/{other_user_id}", headers=auth_headers)
    assert resp.status_code == 404

    # Nor deactivate / restore it.
    deact = await client.post(
        f"/api/v1/users/{other_user_id}/deactivate", headers=auth_headers
    )
    assert deact.status_code == 404
