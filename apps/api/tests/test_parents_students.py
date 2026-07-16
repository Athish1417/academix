"""Student & Parent CRUD + linking tests."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


async def _create_student(
    client: AsyncClient, auth_headers: dict, program_id: str, **overrides
) -> dict:
    payload = {
        "admission_number": f"ADM{uuid.uuid4().hex[:6]}",
        "first_name": "Sam",
        "last_name": "Student",
        "enrollment_status": "enrolled",
        "program_id": program_id,
    }
    payload.update(overrides)
    resp = await client.post("/api/v1/students", headers=auth_headers, json=payload)
    assert resp.status_code == 201, resp.text
    return resp.json()["data"]


@pytest.mark.asyncio
async def test_student_crud_happy_path(
    client: AsyncClient, auth_headers: dict, base_academics: dict
) -> None:
    student = await _create_student(
        client, auth_headers, base_academics["program"]["id"], gender="male"
    )
    assert student["program"]["id"] == base_academics["program"]["id"]
    student_id = student["id"]

    patch = await client.patch(
        f"/api/v1/students/{student_id}",
        headers=auth_headers,
        json={"enrollment_status": "graduated", "roll_number": "R-12"},
    )
    assert patch.status_code == 200
    assert patch.json()["data"]["enrollment_status"] == "graduated"

    delete = await client.delete(
        f"/api/v1/students/{student_id}", headers=auth_headers
    )
    assert delete.status_code == 204


@pytest.mark.asyncio
async def test_student_duplicate_admission_number(
    client: AsyncClient, auth_headers: dict, base_academics: dict
) -> None:
    adm = f"ADM{uuid.uuid4().hex[:6]}"
    payload = {"admission_number": adm, "first_name": "A", "last_name": "B"}
    first = await client.post("/api/v1/students", headers=auth_headers, json=payload)
    assert first.status_code == 201
    second = await client.post("/api/v1/students", headers=auth_headers, json=payload)
    assert second.status_code == 409


@pytest.mark.asyncio
async def test_parent_links_to_students(
    client: AsyncClient, auth_headers: dict, base_academics: dict
) -> None:
    student = await _create_student(
        client, auth_headers, base_academics["program"]["id"]
    )
    create = await client.post(
        "/api/v1/parents",
        headers=auth_headers,
        json={
            "first_name": "Pat",
            "last_name": "Parent",
            "phone": "+15550000",
            "student_ids": [student["id"]],
        },
    )
    assert create.status_code == 201, create.text
    parent = create.json()["data"]
    assert len(parent["students"]) == 1
    assert parent["students"][0]["id"] == student["id"]

    # The link is visible from the student side too.
    get_student = await client.get(
        f"/api/v1/students/{student['id']}", headers=auth_headers
    )
    assert any(p["id"] == parent["id"] for p in get_student.json()["data"]["parents"])


@pytest.mark.asyncio
async def test_student_create_denied_for_low_priv(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    resp = await client.post(
        "/api/v1/students",
        headers=low_priv_headers,
        json={
            "admission_number": f"X{uuid.uuid4().hex[:6]}",
            "first_name": "X",
            "last_name": "Y",
        },
    )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_parent_invalid_student_link(
    client: AsyncClient, auth_headers: dict
) -> None:
    resp = await client.post(
        "/api/v1/parents",
        headers=auth_headers,
        json={
            "first_name": "Bad",
            "last_name": "Link",
            "student_ids": [str(uuid.uuid4())],
        },
    )
    assert resp.status_code == 422
