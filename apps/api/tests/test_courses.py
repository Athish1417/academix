"""Course CRUD + teacher assignment + FK validation tests."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_course_crud_with_teacher_assignment(
    client: AsyncClient, auth_headers: dict, base_academics: dict
) -> None:
    code = f"CRS{uuid.uuid4().hex[:6]}"
    create = await client.post(
        "/api/v1/courses",
        headers=auth_headers,
        json={
            "name": "Algebra I",
            "code": code,
            "credits": 3,
            "program_id": base_academics["program"]["id"],
            "subject_id": base_academics["subject"]["id"],
            "teacher_ids": [base_academics["teacher"]["id"]],
        },
    )
    assert create.status_code == 201, create.text
    course = create.json()["data"]
    assert course["program"]["id"] == base_academics["program"]["id"]
    assert course["subject"]["id"] == base_academics["subject"]["id"]
    assert len(course["teachers"]) == 1
    course_id = course["id"]

    # Clear teacher assignment via update.
    patch = await client.patch(
        f"/api/v1/courses/{course_id}",
        headers=auth_headers,
        json={"teacher_ids": []},
    )
    assert patch.status_code == 200
    assert patch.json()["data"]["teachers"] == []

    delete = await client.delete(f"/api/v1/courses/{course_id}", headers=auth_headers)
    assert delete.status_code == 204


@pytest.mark.asyncio
async def test_course_invalid_program(
    client: AsyncClient, auth_headers: dict, base_academics: dict
) -> None:
    resp = await client.post(
        "/api/v1/courses",
        headers=auth_headers,
        json={
            "name": "Bad Course",
            "code": f"BC{uuid.uuid4().hex[:6]}",
            "program_id": str(uuid.uuid4()),
            "subject_id": base_academics["subject"]["id"],
        },
    )
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "VALIDATION_ERROR"


@pytest.mark.asyncio
async def test_course_invalid_teacher(
    client: AsyncClient, auth_headers: dict, base_academics: dict
) -> None:
    resp = await client.post(
        "/api/v1/courses",
        headers=auth_headers,
        json={
            "name": "Bad Teacher Course",
            "code": f"BTC{uuid.uuid4().hex[:6]}",
            "program_id": base_academics["program"]["id"],
            "subject_id": base_academics["subject"]["id"],
            "teacher_ids": [str(uuid.uuid4())],
        },
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_course_duplicate_code_conflict(
    client: AsyncClient, auth_headers: dict, base_academics: dict
) -> None:
    payload = {
        "name": "Dup Course",
        "code": f"CDUP{uuid.uuid4().hex[:6]}",
        "program_id": base_academics["program"]["id"],
        "subject_id": base_academics["subject"]["id"],
    }
    first = await client.post("/api/v1/courses", headers=auth_headers, json=payload)
    assert first.status_code == 201
    second = await client.post("/api/v1/courses", headers=auth_headers, json=payload)
    assert second.status_code == 409
