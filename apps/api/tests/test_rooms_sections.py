"""Room and Section CRUD + student section-assignment tests."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_room_crud_and_duplicate(
    client: AsyncClient, auth_headers: dict
) -> None:
    s = uuid.uuid4().hex[:6]
    payload = {"name": "Lab 1", "code": f"LAB{s}", "room_type": "lab", "capacity": 30}
    first = await client.post("/api/v1/rooms", headers=auth_headers, json=payload)
    assert first.status_code == 201, first.text
    assert first.json()["data"]["room_type"] == "lab"
    dup = await client.post("/api/v1/rooms", headers=auth_headers, json=payload)
    assert dup.status_code == 409


@pytest.mark.asyncio
async def test_room_create_denied_for_low_priv(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    resp = await client.post(
        "/api/v1/rooms",
        headers=low_priv_headers,
        json={"name": "X", "code": f"X{uuid.uuid4().hex[:6]}"},
    )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_section_crud_and_fk_validation(
    client: AsyncClient, auth_headers: dict, base_academics: dict
) -> None:
    s = uuid.uuid4().hex[:6]
    create = await client.post(
        "/api/v1/sections",
        headers=auth_headers,
        json={
            "name": "A",
            "code": f"SEC{s}",
            "program_id": base_academics["program"]["id"],
            "class_teacher_id": base_academics["teacher"]["id"],
        },
    )
    assert create.status_code == 201, create.text
    section = create.json()["data"]
    assert section["program"]["id"] == base_academics["program"]["id"]
    assert section["class_teacher"]["id"] == base_academics["teacher"]["id"]

    # Invalid program_id -> 422
    bad = await client.post(
        "/api/v1/sections",
        headers=auth_headers,
        json={"name": "B", "code": f"BAD{s}", "program_id": str(uuid.uuid4())},
    )
    assert bad.status_code == 422


@pytest.mark.asyncio
async def test_student_section_assignment(
    client: AsyncClient, auth_headers: dict, base_operations: dict
) -> None:
    student = base_operations["students"][0]
    section = base_operations["section"]
    # The student created in the fixture carries the section.
    got = await client.get(
        f"/api/v1/students/{student['id']}", headers=auth_headers
    )
    assert got.status_code == 200
    assert got.json()["data"]["section"]["id"] == section["id"]
