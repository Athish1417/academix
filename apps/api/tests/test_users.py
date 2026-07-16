"""User CRUD + RBAC + tenant-rule tests."""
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


@pytest.mark.asyncio
async def test_user_crud_happy_path(client: AsyncClient, auth_headers: dict) -> None:
    teacher_role = await _get_role_id(client, auth_headers, "teacher")
    email = f"jane_{uuid.uuid4().hex[:8]}@school.edu"

    # Create
    create = await client.post(
        "/api/v1/users",
        headers=auth_headers,
        json={
            "email": email,
            "full_name": "Jane Doe",
            "password": "Password123",
            "phone": "+15551234",
            "role_ids": [teacher_role],
            "is_active": True,
        },
    )
    assert create.status_code == 201, create.text
    user = create.json()["data"]
    assert user["email"] == email
    assert user["roles"][0]["name"] == "teacher"
    assert "dashboard:read" in user["permissions"]
    user_id = user["id"]

    # Read
    get = await client.get(f"/api/v1/users/{user_id}", headers=auth_headers)
    assert get.status_code == 200
    assert get.json()["data"]["full_name"] == "Jane Doe"

    # List + search
    lst = await client.get(f"/api/v1/users?search=jane", headers=auth_headers)
    assert lst.status_code == 200
    body = lst.json()
    assert "meta" in body and body["meta"]["page"] == 1
    assert any(u["id"] == user_id for u in body["data"])

    # Update
    patch = await client.patch(
        f"/api/v1/users/{user_id}",
        headers=auth_headers,
        json={"full_name": "Jane Smith", "is_active": False},
    )
    assert patch.status_code == 200
    assert patch.json()["data"]["full_name"] == "Jane Smith"
    assert patch.json()["data"]["is_active"] is False

    # Reset password
    rp = await client.post(
        f"/api/v1/users/{user_id}/reset-password",
        headers=auth_headers,
        json={"new_password": "NewPassword123"},
    )
    assert rp.status_code == 204

    # Delete (soft)
    delete = await client.delete(f"/api/v1/users/{user_id}", headers=auth_headers)
    assert delete.status_code == 204

    # Now 404
    gone = await client.get(f"/api/v1/users/{user_id}", headers=auth_headers)
    assert gone.status_code == 404
    assert gone.json()["error"]["code"] == "NOT_FOUND"


@pytest.mark.asyncio
async def test_duplicate_email_conflict(client: AsyncClient, auth_headers: dict) -> None:
    teacher_role = await _get_role_id(client, auth_headers, "teacher")
    email = f"dup_{uuid.uuid4().hex[:8]}@school.edu"
    payload = {
        "email": email,
        "full_name": "Dup User",
        "password": "Password123",
        "role_ids": [teacher_role],
    }
    first = await client.post("/api/v1/users", headers=auth_headers, json=payload)
    assert first.status_code == 201

    second = await client.post("/api/v1/users", headers=auth_headers, json=payload)
    assert second.status_code == 409
    assert second.json()["error"]["code"] == "CONFLICT"


@pytest.mark.asyncio
async def test_create_user_validation_error(client: AsyncClient, auth_headers: dict) -> None:
    resp = await client.post(
        "/api/v1/users",
        headers=auth_headers,
        json={"email": "not-an-email", "full_name": "X", "password": "short"},
    )
    assert resp.status_code == 422
    body = resp.json()
    assert body["error"]["code"] == "VALIDATION_ERROR"
    assert isinstance(body["error"]["details"], list)


@pytest.mark.asyncio
async def test_permission_denied_for_low_priv(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    # Teacher has only dashboard:read -> user:read is denied.
    resp = await client.get("/api/v1/users", headers=low_priv_headers)
    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "FORBIDDEN"


@pytest.mark.asyncio
async def test_low_priv_can_access_me(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    resp = await client.get("/api/v1/auth/me", headers=low_priv_headers)
    assert resp.status_code == 200
    perms = resp.json()["data"]["permissions"]
    # Teacher role (Phase 2): dashboard + read-only academics, but no user admin.
    assert "dashboard:read" in perms
    assert "student:read" in perms
    assert "user:read" not in perms


@pytest.mark.asyncio
async def test_cannot_delete_last_super_admin(
    client: AsyncClient, auth_headers: dict
) -> None:
    me = await client.get("/api/v1/auth/me", headers=auth_headers)
    super_id = me.json()["data"]["id"]

    resp = await client.delete(f"/api/v1/users/{super_id}", headers=auth_headers)
    # Deleting self is blocked (409) which also protects the last super admin.
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "CONFLICT"
