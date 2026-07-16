"""Admission CRUD + application pipeline tests."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


async def _create_admission(
    client: AsyncClient, auth_headers: dict, program_id: str | None = None
) -> dict:
    payload = {
        "application_number": f"APP{uuid.uuid4().hex[:6]}",
        "first_name": "Nia",
        "last_name": "Applicant",
        "email": f"nia_{uuid.uuid4().hex[:6]}@mail.com",
        "gender": "female",
        "parent_name": "Chris Applicant",
        "parent_phone": "+15551111",
    }
    if program_id:
        payload["program_id"] = program_id
    resp = await client.post("/api/v1/admissions", headers=auth_headers, json=payload)
    assert resp.status_code == 201, resp.text
    return resp.json()["data"]


@pytest.mark.asyncio
async def test_admission_full_pipeline_enroll_creates_student(
    client: AsyncClient, auth_headers: dict, base_academics: dict
) -> None:
    admission = await _create_admission(
        client, auth_headers, base_academics["program"]["id"]
    )
    assert admission["status"] == "submitted"
    aid = admission["id"]

    review = await client.post(
        f"/api/v1/admissions/{aid}/review", headers=auth_headers, json={}
    )
    assert review.status_code == 200
    assert review.json()["data"]["status"] == "under_review"

    approve = await client.post(
        f"/api/v1/admissions/{aid}/approve",
        headers=auth_headers,
        json={"notes": "Strong candidate"},
    )
    assert approve.status_code == 200
    assert approve.json()["data"]["status"] == "approved"

    adm_no = f"ENR{uuid.uuid4().hex[:6]}"
    enroll = await client.post(
        f"/api/v1/admissions/{aid}/enroll",
        headers=auth_headers,
        json={"admission_number": adm_no, "create_parent": True},
    )
    assert enroll.status_code == 200, enroll.text
    enrolled = enroll.json()["data"]
    assert enrolled["status"] == "enrolled"
    assert enrolled["student"] is not None
    student_id = enrolled["student"]["id"]

    # The created student is retrievable and carries the applicant's data.
    student = await client.get(f"/api/v1/students/{student_id}", headers=auth_headers)
    assert student.status_code == 200
    body = student.json()["data"]
    assert body["admission_number"] == adm_no
    assert body["first_name"] == "Nia"
    # A guardian parent was created and linked.
    assert len(body["parents"]) == 1


@pytest.mark.asyncio
async def test_admission_reject_path(
    client: AsyncClient, auth_headers: dict
) -> None:
    admission = await _create_admission(client, auth_headers)
    aid = admission["id"]
    reject = await client.post(
        f"/api/v1/admissions/{aid}/reject",
        headers=auth_headers,
        json={"notes": "Incomplete documents"},
    )
    assert reject.status_code == 200
    assert reject.json()["data"]["status"] == "rejected"


@pytest.mark.asyncio
async def test_admission_illegal_transition_conflict(
    client: AsyncClient, auth_headers: dict
) -> None:
    # Cannot enroll an application that has not been approved.
    admission = await _create_admission(client, auth_headers)
    aid = admission["id"]
    resp = await client.post(
        f"/api/v1/admissions/{aid}/enroll",
        headers=auth_headers,
        json={"admission_number": f"X{uuid.uuid4().hex[:6]}"},
    )
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "CONFLICT"


@pytest.mark.asyncio
async def test_admission_duplicate_application_number(
    client: AsyncClient, auth_headers: dict
) -> None:
    app_no = f"APP{uuid.uuid4().hex[:6]}"
    payload = {
        "application_number": app_no,
        "first_name": "A",
        "last_name": "B",
    }
    first = await client.post("/api/v1/admissions", headers=auth_headers, json=payload)
    assert first.status_code == 201
    second = await client.post(
        "/api/v1/admissions", headers=auth_headers, json=payload
    )
    assert second.status_code == 409


@pytest.mark.asyncio
async def test_admission_read_denied_for_low_priv(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    # Teacher role has no admission permissions.
    resp = await client.get("/api/v1/admissions", headers=low_priv_headers)
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_academics_meta_enums(
    client: AsyncClient, auth_headers: dict
) -> None:
    resp = await client.get("/api/v1/academics/meta/enums", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert "submitted" in data["admission_statuses"]
    assert "male" in data["genders"]
    assert "senior_secondary" in data["program_levels"]
