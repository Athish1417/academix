"""Exam / marks / grade-calculation / report-card tests."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_exam_type_duplicate_conflict(
    client: AsyncClient, auth_headers: dict
) -> None:
    payload = {"name": "Final", "code": f"FIN{uuid.uuid4().hex[:6]}"}
    first = await client.post("/api/v1/exam-types", headers=auth_headers, json=payload)
    assert first.status_code == 201
    dup = await client.post("/api/v1/exam-types", headers=auth_headers, json=payload)
    assert dup.status_code == 409


@pytest.mark.asyncio
async def test_grade_scale_with_bands(
    client: AsyncClient, auth_headers: dict
) -> None:
    resp = await client.post(
        "/api/v1/grade-scales",
        headers=auth_headers,
        json={
            "name": "GPA",
            "code": f"GPA{uuid.uuid4().hex[:6]}",
            "bands": [
                {"grade": "A", "min_percent": 80, "max_percent": 100, "grade_point": 4.0},
                {"grade": "B", "min_percent": 60, "max_percent": 79.99, "grade_point": 3.0},
            ],
        },
    )
    assert resp.status_code == 201, resp.text
    assert len(resp.json()["data"]["bands"]) == 2


@pytest.mark.asyncio
async def test_marks_entry_grade_calc_and_report(
    client: AsyncClient, auth_headers: dict, base_operations: dict
) -> None:
    schedule_id = base_operations["schedule"]["id"]
    exam_id = base_operations["exam"]["id"]
    s0, s1 = base_operations["students"]

    entry = await client.post(
        "/api/v1/marks/bulk",
        headers=auth_headers,
        json={
            "exam_schedule_id": schedule_id,
            "entries": [
                {"student_id": s0["id"], "marks_obtained": 85},
                {"student_id": s1["id"], "marks_obtained": 20},
            ],
        },
    )
    assert entry.status_code == 201, entry.text
    marks = {m["student_id"]: m for m in entry.json()["data"]}
    # 85% -> A, 20% -> F per the seeded default scale.
    assert marks[s0["id"]]["grade"] == "A"
    assert marks[s1["id"]]["grade"] == "F"

    # Report card for the high scorer -> pass.
    r0 = await client.get(
        f"/api/v1/marks/report/{exam_id}/{s0['id']}", headers=auth_headers
    )
    assert r0.status_code == 200, r0.text
    report = r0.json()["data"]
    assert report["percentage"] == 85.0
    assert report["overall_grade"] == "A"
    assert report["result"] == "pass"
    assert len(report["subjects"]) == 1

    # Report card for the low scorer -> fail.
    r1 = await client.get(
        f"/api/v1/marks/report/{exam_id}/{s1['id']}", headers=auth_headers
    )
    assert r1.json()["data"]["result"] == "fail"


@pytest.mark.asyncio
async def test_marks_exceeding_max_rejected(
    client: AsyncClient, auth_headers: dict, base_operations: dict
) -> None:
    resp = await client.post(
        "/api/v1/marks/bulk",
        headers=auth_headers,
        json={
            "exam_schedule_id": base_operations["schedule"]["id"],
            "entries": [{"student_id": base_operations["students"][0]["id"], "marks_obtained": 150}],
        },
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_exam_create_denied_for_low_priv(
    client: AsyncClient, low_priv_headers: dict, base_operations: dict
) -> None:
    resp = await client.post(
        "/api/v1/exams",
        headers=low_priv_headers,
        json={
            "name": "X",
            "code": f"X{uuid.uuid4().hex[:6]}",
            "exam_type_id": base_operations["exam_type"]["id"],
        },
    )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_teacher_can_enter_marks(
    client: AsyncClient, low_priv_headers: dict, base_operations: dict
) -> None:
    # The teacher role has mark:create.
    resp = await client.post(
        "/api/v1/marks/bulk",
        headers=low_priv_headers,
        json={
            "exam_schedule_id": base_operations["schedule"]["id"],
            "entries": [{"student_id": base_operations["students"][0]["id"], "marks_obtained": 70}],
        },
    )
    assert resp.status_code == 201, resp.text
    assert resp.json()["data"][0]["grade"] == "B"
