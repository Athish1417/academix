"""Teacher CRUD + RBAC tests."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_teacher_crud_happy_path(
    client: AsyncClient, auth_headers: dict, base_academics: dict
) -> None:
    code = f"T{uuid.uuid4().hex[:6]}"
    create = await client.post(
        "/api/v1/teachers",
        headers=auth_headers,
        json={
            "employee_code": code,
            "first_name": "Ada",
            "last_name": "Lovelace",
            "email": f"ada_{uuid.uuid4().hex[:6]}@school.edu",
            "gender": "female",
            "status": "active",
            "department_id": base_academics["department"]["id"],
        },
    )
    assert create.status_code == 201, create.text
    teacher = create.json()["data"]
    assert teacher["full_name"] == "Ada Lovelace"
    assert teacher["department"]["id"] == base_academics["department"]["id"]
    teacher_id = teacher["id"]

    patch = await client.patch(
        f"/api/v1/teachers/{teacher_id}",
        headers=auth_headers,
        json={"status": "on_leave", "designation": "Head of Science"},
    )
    assert patch.status_code == 200
    assert patch.json()["data"]["status"] == "on_leave"

    lst = await client.get("/api/v1/teachers?search=lovelace", headers=auth_headers)
    assert lst.status_code == 200
    assert any(t["id"] == teacher_id for t in lst.json()["data"])

    delete = await client.delete(
        f"/api/v1/teachers/{teacher_id}", headers=auth_headers
    )
    assert delete.status_code == 204


@pytest.mark.asyncio
async def test_teacher_duplicate_employee_code_conflict(
    client: AsyncClient, auth_headers: dict
) -> None:
    payload = {
        "employee_code": f"TDUP{uuid.uuid4().hex[:6]}",
        "first_name": "A",
        "last_name": "B",
    }
    first = await client.post("/api/v1/teachers", headers=auth_headers, json=payload)
    assert first.status_code == 201
    second = await client.post("/api/v1/teachers", headers=auth_headers, json=payload)
    assert second.status_code == 409


@pytest.mark.asyncio
async def test_teacher_create_denied_for_low_priv(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    resp = await client.post(
        "/api/v1/teachers",
        headers=low_priv_headers,
        json={
            "employee_code": f"X{uuid.uuid4().hex[:6]}",
            "first_name": "X",
            "last_name": "Y",
        },
    )
    assert resp.status_code == 403
