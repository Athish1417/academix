"""Program CRUD + RBAC tests."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_program_crud_happy_path(
    client: AsyncClient, auth_headers: dict, base_academics: dict
) -> None:
    code = f"PRG{uuid.uuid4().hex[:6]}"
    create = await client.post(
        "/api/v1/programs",
        headers=auth_headers,
        json={
            "name": "Senior Secondary Science",
            "code": code,
            "level": "senior_secondary",
            "duration_years": 2,
            "department_id": base_academics["department"]["id"],
        },
    )
    assert create.status_code == 201, create.text
    program = create.json()["data"]
    assert program["level"] == "senior_secondary"
    assert program["department"]["id"] == base_academics["department"]["id"]
    program_id = program["id"]

    patch = await client.patch(
        f"/api/v1/programs/{program_id}",
        headers=auth_headers,
        json={"duration_years": 3},
    )
    assert patch.status_code == 200
    assert patch.json()["data"]["duration_years"] == 3

    delete = await client.delete(
        f"/api/v1/programs/{program_id}", headers=auth_headers
    )
    assert delete.status_code == 204


@pytest.mark.asyncio
async def test_program_duplicate_code_conflict(
    client: AsyncClient, auth_headers: dict
) -> None:
    payload = {"name": "Prog", "code": f"PDUP{uuid.uuid4().hex[:6]}", "level": "primary"}
    first = await client.post("/api/v1/programs", headers=auth_headers, json=payload)
    assert first.status_code == 201
    second = await client.post("/api/v1/programs", headers=auth_headers, json=payload)
    assert second.status_code == 409


@pytest.mark.asyncio
async def test_program_invalid_level(client: AsyncClient, auth_headers: dict) -> None:
    resp = await client.post(
        "/api/v1/programs",
        headers=auth_headers,
        json={"name": "P", "code": f"PL{uuid.uuid4().hex[:6]}", "level": "wizardry"},
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_program_create_denied_for_low_priv(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    resp = await client.post(
        "/api/v1/programs",
        headers=low_priv_headers,
        json={"name": "X", "code": f"X{uuid.uuid4().hex[:6]}", "level": "primary"},
    )
    assert resp.status_code == 403
