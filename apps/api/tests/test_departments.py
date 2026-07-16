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
