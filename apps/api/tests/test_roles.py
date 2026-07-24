"""Role + permission endpoint tests."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


async def _permission_ids(client: AsyncClient, headers: dict, codes: list[str]) -> list[str]:
    resp = await client.get("/api/v1/permissions", headers=headers)
    assert resp.status_code == 200, resp.text
    by_code = {p["code"]: p["id"] for p in resp.json()["data"]}
    return [by_code[c] for c in codes]


@pytest.mark.asyncio
async def test_list_permissions(client: AsyncClient, auth_headers: dict) -> None:
    resp = await client.get("/api/v1/permissions", headers=auth_headers)
    assert resp.status_code == 200
    codes = {p["code"] for p in resp.json()["data"]}
    assert {"dashboard:read", "user:read", "role:read", "audit:read"} <= codes


@pytest.mark.asyncio
async def test_list_roles_has_system_roles(client: AsyncClient, auth_headers: dict) -> None:
    resp = await client.get("/api/v1/roles?page_size=100", headers=auth_headers)
    assert resp.status_code == 200
    names = {r["name"] for r in resp.json()["data"]}
    # All 16 seeded roles present.
    assert {
        "chairman",
        "principal",
        "vice_principal",
        "academic_dean",
        "teacher",
        "class_teacher",
        "receptionist",
    } <= names
    assert len(names) == 16


@pytest.mark.asyncio
async def test_role_crud_happy_path(client: AsyncClient, auth_headers: dict) -> None:
    perm_ids = await _permission_ids(client, auth_headers, ["dashboard:read", "user:read"])
    name = f"librarian_{uuid.uuid4().hex[:6]}"

    create = await client.post(
        "/api/v1/roles",
        headers=auth_headers,
        json={
            "name": name,
            "label": "Custom Librarian",
            "description": "Manages library",
            "permission_ids": perm_ids,
        },
    )
    assert create.status_code == 201, create.text
    role = create.json()["data"]
    assert role["name"] == name
    assert role["is_system"] is False
    assert set(role["permissions"]) == {"dashboard:read", "user:read"}
    role_id = role["id"]

    # Get with counts
    get = await client.get(f"/api/v1/roles/{role_id}", headers=auth_headers)
    assert get.status_code == 200
    assert get.json()["data"]["user_count"] == 0

    # Update permissions
    dash_only = await _permission_ids(client, auth_headers, ["dashboard:read"])
    patch = await client.patch(
        f"/api/v1/roles/{role_id}",
        headers=auth_headers,
        json={"label": "Renamed", "permission_ids": dash_only},
    )
    assert patch.status_code == 200
    assert patch.json()["data"]["label"] == "Renamed"
    assert patch.json()["data"]["permissions"] == ["dashboard:read"]

    # Delete (custom, unassigned) -> ok
    delete = await client.delete(f"/api/v1/roles/{role_id}", headers=auth_headers)
    assert delete.status_code == 204


@pytest.mark.asyncio
async def test_duplicate_role_name_conflict(client: AsyncClient, auth_headers: dict) -> None:
    resp = await client.post(
        "/api/v1/roles",
        headers=auth_headers,
        json={"name": "teacher", "label": "Dup Teacher", "permission_ids": []},
    )
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "CONFLICT"


@pytest.mark.asyncio
async def test_cannot_delete_system_role(client: AsyncClient, auth_headers: dict) -> None:
    roles = await client.get("/api/v1/roles?page_size=100", headers=auth_headers)
    teacher = next(r for r in roles.json()["data"] if r["name"] == "teacher")
    resp = await client.delete(f"/api/v1/roles/{teacher['id']}", headers=auth_headers)
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "CONFLICT"


@pytest.mark.asyncio
async def test_meta_enums(client: AsyncClient, auth_headers: dict) -> None:
    resp = await client.get("/api/v1/meta/enums", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert len(data["roles"]) == 16
    assert any(p["code"] == "dashboard:read" for p in data["permissions"])


@pytest.mark.asyncio
async def test_health_public(client: AsyncClient) -> None:
    resp = await client.get("/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["db"] == "ok"
