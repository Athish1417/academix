"""Department CRUD + RBAC + dependency-guard tests."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_department_crud_happy_path(
    client: AsyncClient, auth_headers: dict
) -> None:
    code = f"DEP{uuid.uuid4().hex[:6]}"
    create = await client.post(
        "/api/v1/departments",
        headers=auth_headers,
        json={"name": "Humanities", "code": code, "description": "Arts & letters"},
    )
    assert create.status_code == 201, create.text
    dept = create.json()["data"]
    assert dept["code"] == code
    dept_id = dept["id"]

    get = await client.get(f"/api/v1/departments/{dept_id}", headers=auth_headers)
    assert get.status_code == 200

    lst = await client.get(
        f"/api/v1/departments?search=humanit", headers=auth_headers
    )
    assert lst.status_code == 200
    assert any(d["id"] == dept_id for d in lst.json()["data"])

    patch = await client.patch(
        f"/api/v1/departments/{dept_id}",
        headers=auth_headers,
        json={"name": "Humanities & Arts"},
    )
    assert patch.status_code == 200
    assert patch.json()["data"]["name"] == "Humanities & Arts"

    delete = await client.delete(
        f"/api/v1/departments/{dept_id}", headers=auth_headers
    )
    assert delete.status_code == 204

    gone = await client.get(f"/api/v1/departments/{dept_id}", headers=auth_headers)
    assert gone.status_code == 404


@pytest.mark.asyncio
async def test_department_duplicate_code_conflict(
    client: AsyncClient, auth_headers: dict
) -> None:
    code = f"DUP{uuid.uuid4().hex[:6]}"
    payload = {"name": "Dept A", "code": code}
    first = await client.post("/api/v1/departments", headers=auth_headers, json=payload)
    assert first.status_code == 201
    second = await client.post(
        "/api/v1/departments", headers=auth_headers, json=payload
    )
    assert second.status_code == 409
    assert second.json()["error"]["code"] == "CONFLICT"


@pytest.mark.asyncio
async def test_department_validation_error(
    client: AsyncClient, auth_headers: dict
) -> None:
    resp = await client.post(
        "/api/v1/departments", headers=auth_headers, json={"name": ""}
    )
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "VALIDATION_ERROR"


@pytest.mark.asyncio
async def test_department_create_denied_for_low_priv(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    resp = await client.post(
        "/api/v1/departments",
        headers=low_priv_headers,
        json={"name": "X", "code": f"X{uuid.uuid4().hex[:6]}"},
    )
    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "FORBIDDEN"


@pytest.mark.asyncio
async def test_department_low_priv_can_read(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    # Teacher role has department:read.
    resp = await client.get("/api/v1/departments", headers=low_priv_headers)
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_department_delete_blocked_with_dependents(
    client: AsyncClient, auth_headers: dict, base_academics: dict
) -> None:
    # base_academics created a subject/program/teacher under the department.
    dept_id = base_academics["department"]["id"]
    resp = await client.delete(f"/api/v1/departments/{dept_id}", headers=auth_headers)
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "CONFLICT"


async def _make_department(client: AsyncClient, headers: dict, name: str) -> dict:
    resp = await client.post(
        "/api/v1/departments",
        headers=headers,
        json={"name": name, "code": f"D{uuid.uuid4().hex[:6]}"},
    )
    assert resp.status_code == 201, resp.text
    return resp.json()["data"]


async def _teacher_role_id(client: AsyncClient, headers: dict) -> str:
    resp = await client.get("/api/v1/roles?page_size=100", headers=headers)
    return next(r["id"] for r in resp.json()["data"] if r["name"] == "teacher")


@pytest.mark.asyncio
async def test_department_duplicate_name_conflict(
    client: AsyncClient, auth_headers: dict
) -> None:
    name = f"Physics {uuid.uuid4().hex[:5]}"
    await _make_department(client, auth_headers, name)
    dup = await client.post(
        "/api/v1/departments",
        headers=auth_headers,
        json={"name": name, "code": f"P{uuid.uuid4().hex[:6]}"},
    )
    assert dup.status_code == 409
    assert dup.json()["error"]["code"] == "CONFLICT"


@pytest.mark.asyncio
async def test_department_activate_deactivate(
    client: AsyncClient, auth_headers: dict
) -> None:
    dept = await _make_department(client, auth_headers, f"Chem {uuid.uuid4().hex[:5]}")
    did = dept["id"]

    off = await client.post(f"/api/v1/departments/{did}/deactivate", headers=auth_headers)
    assert off.status_code == 200
    assert off.json()["data"]["is_active"] is False

    on = await client.post(f"/api/v1/departments/{did}/activate", headers=auth_headers)
    assert on.status_code == 200
    assert on.json()["data"]["is_active"] is True


@pytest.mark.asyncio
async def test_department_soft_delete_then_restore(
    client: AsyncClient, auth_headers: dict
) -> None:
    dept = await _make_department(client, auth_headers, f"Bio {uuid.uuid4().hex[:5]}")
    did = dept["id"]

    assert (await client.delete(f"/api/v1/departments/{did}", headers=auth_headers)).status_code == 204
    # Hidden from default listing, visible under deleted listing.
    default = await client.get("/api/v1/departments?page_size=100", headers=auth_headers)
    assert did not in {d["id"] for d in default.json()["data"]}
    deleted = await client.get(
        "/api/v1/departments?deleted=true&page_size=100", headers=auth_headers
    )
    assert did in {d["id"] for d in deleted.json()["data"]}

    restore = await client.post(f"/api/v1/departments/{did}/restore", headers=auth_headers)
    assert restore.status_code == 200
    assert restore.json()["data"]["is_active"] is True
    assert (await client.get(f"/api/v1/departments/{did}", headers=auth_headers)).status_code == 200

    again = await client.post(f"/api/v1/departments/{did}/restore", headers=auth_headers)
    assert again.status_code == 409


@pytest.mark.asyncio
async def test_department_delete_blocked_by_active_user_then_force(
    client: AsyncClient, auth_headers: dict
) -> None:
    dept = await _make_department(client, auth_headers, f"Admin {uuid.uuid4().hex[:5]}")
    did = dept["id"]
    role_id = await _teacher_role_id(client, auth_headers)
    created = await client.post(
        "/api/v1/users",
        headers=auth_headers,
        json={
            "email": f"deptuser_{uuid.uuid4().hex[:8]}@school.edu",
            "first_name": "Dept",
            "last_name": "User",
            "password": "Password123",
            "role_ids": [role_id],
            "department_id": did,
        },
    )
    assert created.status_code == 201, created.text
    user_id = created.json()["data"]["id"]

    # Blocked while an active user is assigned.
    blocked = await client.delete(f"/api/v1/departments/{did}", headers=auth_headers)
    assert blocked.status_code == 409
    assert "active user" in blocked.json()["error"]["message"].lower()

    # Force delete unlinks the user and removes the department.
    forced = await client.delete(
        f"/api/v1/departments/{did}?force=true", headers=auth_headers
    )
    assert forced.status_code == 204
    user = await client.get(f"/api/v1/users/{user_id}", headers=auth_headers)
    assert user.json()["data"]["department_id"] is None


@pytest.mark.asyncio
async def test_department_invalid_head_teacher(
    client: AsyncClient, auth_headers: dict
) -> None:
    resp = await client.post(
        "/api/v1/departments",
        headers=auth_headers,
        json={
            "name": "Bad Head",
            "code": f"BH{uuid.uuid4().hex[:6]}",
            "head_teacher_id": str(uuid.uuid4()),
        },
    )
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "VALIDATION_ERROR"
