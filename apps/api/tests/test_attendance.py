"""Attendance marking tests: daily, subject-wise, teacher-wise, summary."""
from __future__ import annotations

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_bulk_daily_and_subject_wise(
    client: AsyncClient, auth_headers: dict, base_operations: dict
) -> None:
    section_id = base_operations["section"]["id"]
    subject_id = base_operations["subject"]["id"]
    teacher_id = base_operations["teacher"]["id"]
    students = base_operations["students"]
    entries = [
        {"student_id": students[0]["id"], "status": "present"},
        {"student_id": students[1]["id"], "status": "absent"},
    ]

    # Daily (no subject).
    daily = await client.post(
        "/api/v1/attendance/bulk",
        headers=auth_headers,
        json={
            "section_id": section_id,
            "attendance_date": "2026-07-01",
            "marked_by_teacher_id": teacher_id,
            "entries": entries,
        },
    )
    assert daily.status_code == 201, daily.text
    assert len(daily.json()["data"]) == 2

    # Re-marking the same day upserts (no duplicates).
    again = await client.post(
        "/api/v1/attendance/bulk",
        headers=auth_headers,
        json={
            "section_id": section_id,
            "attendance_date": "2026-07-01",
            "marked_by_teacher_id": teacher_id,
            "entries": [{"student_id": students[0]["id"], "status": "late"}],
        },
    )
    assert again.status_code == 201
    assert again.json()["data"][0]["status"] == "late"

    # Subject-wise for the same date is a separate record.
    subj = await client.post(
        "/api/v1/attendance/bulk",
        headers=auth_headers,
        json={
            "section_id": section_id,
            "subject_id": subject_id,
            "attendance_date": "2026-07-01",
            "marked_by_teacher_id": teacher_id,
            "entries": entries,
        },
    )
    assert subj.status_code == 201
    assert subj.json()["data"][0]["subject_id"] == subject_id

    # Summary aggregates counts for the section.
    summary = await client.get(
        f"/api/v1/attendance/summary?section_id={section_id}", headers=auth_headers
    )
    assert summary.status_code == 200
    data = summary.json()["data"]
    assert data["total"] >= 3
    assert data["absent"] >= 1


@pytest.mark.asyncio
async def test_single_attendance_duplicate_conflict(
    client: AsyncClient, auth_headers: dict, base_operations: dict
) -> None:
    student_id = base_operations["students"][0]["id"]
    body = {
        "student_id": student_id,
        "attendance_date": "2026-08-15",
        "status": "present",
    }
    first = await client.post("/api/v1/attendance", headers=auth_headers, json=body)
    assert first.status_code == 201, first.text
    dup = await client.post("/api/v1/attendance", headers=auth_headers, json=body)
    assert dup.status_code == 409


@pytest.mark.asyncio
async def test_teacher_can_mark_attendance(
    client: AsyncClient, low_priv_headers: dict, base_operations: dict
) -> None:
    # The teacher role has attendance:create.
    resp = await client.post(
        "/api/v1/attendance/bulk",
        headers=low_priv_headers,
        json={
            "section_id": base_operations["section"]["id"],
            "attendance_date": "2026-09-09",
            "entries": [{"student_id": base_operations["students"][0]["id"], "status": "present"}],
        },
    )
    assert resp.status_code == 201, resp.text
