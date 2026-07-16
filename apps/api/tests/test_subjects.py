"""Subject CRUD + RBAC tests."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_subject_crud_happy_path(
    client: AsyncClient, auth_headers: dict, base_academics: dict
) -> None:
    code = f"SUB{uuid.uuid4().hex[:6]}"
    create = await client.post(
        "/api/v1/subjects",
        headers=auth_headers,
        json={
            "name": "Physics",
            "code": code,
            "credit_hours": 4,
            "department_id": base_academics["department"]["id"],
        },
    )
    assert create.status_code == 201, create.text
    subject = create.json()["data"]
    assert subject["credit_hours"] == 4
    subject_id = subject["id"]

    get = await client.get(f"/api/v1/subjects/{subject_id}", headers=auth_headers)
    assert get.status_code == 200

    delete = await client.delete(
        f"/api/v1/subjects/{subject_id}", headers=auth_headers
    )
    assert delete.status_code == 204


@pytest.mark.asyncio
async def test_subject_duplicate_code_conflict(
    client: AsyncClient, auth_headers: dict
) -> None:
    payload = {"name": "Chem", "code": f"SDUP{uuid.uuid4().hex[:6]}"}
    first = await client.post("/api/v1/subjects", headers=auth_headers, json=payload)
    assert first.status_code == 201
    second = await client.post("/api/v1/subjects", headers=auth_headers, json=payload)
    assert second.status_code == 409


@pytest.mark.asyncio
async def test_subject_invalid_department(
    client: AsyncClient, auth_headers: dict
) -> None:
    resp = await client.post(
        "/api/v1/subjects",
        headers=auth_headers,
        json={
            "name": "Bad",
            "code": f"SB{uuid.uuid4().hex[:6]}",
            "department_id": str(uuid.uuid4()),
        },
    )
    assert resp.status_code == 422
