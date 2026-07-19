"""Timetable slot CRUD + conflict validation tests."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


def _slot(section_id, subject_id, **over):
    base = {
        "section_id": section_id,
        "subject_id": subject_id,
        "day_of_week": 0,  # Monday
        "start_time": "09:00:00",
        "end_time": "10:00:00",
    }
    base.update(over)
    return base


@pytest.mark.asyncio
async def test_timetable_create_and_section_conflict(
    client: AsyncClient, auth_headers: dict, base_operations: dict
) -> None:
    section_id = base_operations["section"]["id"]
    subject_id = base_operations["subject"]["id"]
    teacher_id = base_operations["teacher"]["id"]
    room_id = base_operations["room"]["id"]

    first = await client.post(
        "/api/v1/timetable-slots",
        headers=auth_headers,
        json=_slot(section_id, subject_id, teacher_id=teacher_id, room_id=room_id),
    )
    assert first.status_code == 201, first.text

    # Same section, overlapping time -> conflict.
    overlap = await client.post(
        "/api/v1/timetable-slots",
        headers=auth_headers,
        json=_slot(section_id, subject_id, start_time="09:30:00", end_time="10:30:00"),
    )
    assert overlap.status_code == 409
    assert overlap.json()["error"]["code"] == "CONFLICT"

    # Different day -> no conflict.
    other_day = await client.post(
        "/api/v1/timetable-slots",
        headers=auth_headers,
        json=_slot(section_id, subject_id, day_of_week=1),
    )
    assert other_day.status_code == 201


@pytest.mark.asyncio
async def test_timetable_teacher_and_room_conflicts(
    client: AsyncClient, auth_headers: dict, base_operations: dict
) -> None:
    s = base_operations["suffix"]
    subject_id = base_operations["subject"]["id"]
    teacher_id = base_operations["teacher"]["id"]
    room_id = base_operations["room"]["id"]
    program_id = base_operations["program"]["id"]

    # A second section so the collision is on teacher/room, not section.
    section2 = (
        await client.post(
            "/api/v1/sections",
            headers=auth_headers,
            json={"name": "B", "code": f"SECB{uuid.uuid4().hex[:6]}", "program_id": program_id},
        )
    ).json()["data"]
    section1 = base_operations["section"]["id"]

    a = await client.post(
        "/api/v1/timetable-slots",
        headers=auth_headers,
        json=_slot(section1, subject_id, teacher_id=teacher_id, room_id=room_id),
    )
    assert a.status_code == 201, a.text

    # Same teacher, other section, overlapping -> teacher conflict.
    tconf = await client.post(
        "/api/v1/timetable-slots",
        headers=auth_headers,
        json=_slot(section2["id"], subject_id, teacher_id=teacher_id, start_time="09:30:00", end_time="10:30:00"),
    )
    assert tconf.status_code == 409
    assert "teacher" in tconf.json()["error"]["message"].lower()

    # Same room, other section, overlapping -> room conflict.
    rconf = await client.post(
        "/api/v1/timetable-slots",
        headers=auth_headers,
        json=_slot(section2["id"], subject_id, room_id=room_id, start_time="09:15:00", end_time="09:45:00"),
    )
    assert rconf.status_code == 409
    assert "room" in rconf.json()["error"]["message"].lower()


@pytest.mark.asyncio
async def test_timetable_create_denied_for_low_priv(
    client: AsyncClient, low_priv_headers: dict, base_operations: dict
) -> None:
    resp = await client.post(
        "/api/v1/timetable-slots",
        headers=low_priv_headers,
        json=_slot(base_operations["section"]["id"], base_operations["subject"]["id"]),
    )
    assert resp.status_code == 403
