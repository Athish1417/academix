"""Hostel allocation tests: allocate/vacate, occupancy guards, unified billing."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


async def _create(client: AsyncClient, headers: dict, path: str, payload: dict) -> dict:
    resp = await client.post(path, headers=headers, json=payload)
    assert resp.status_code == 201, resp.text
    return resp.json()["data"]


@pytest.mark.asyncio
async def test_hostel_allocation_lifecycle_and_billing(
    client: AsyncClient, auth_headers: dict, base_operations: dict
) -> None:
    suffix = uuid.uuid4().hex[:6]
    student0 = base_operations["students"][0]["id"]
    student1 = base_operations["students"][1]["id"]

    building = await _create(
        client, auth_headers, "/api/v1/hostel-buildings",
        {"name": "Block A", "code": f"HB{suffix}", "gender": "boys"},
    )
    floor = await _create(
        client, auth_headers, "/api/v1/hostel-floors",
        {"hostel_building_id": building["id"], "name": "Floor 1", "floor_number": 1},
    )
    room = await _create(
        client, auth_headers, "/api/v1/hostel-rooms",
        {"hostel_floor_id": floor["id"], "room_number": f"R{suffix}", "capacity": 2},
    )
    bed = await _create(
        client, auth_headers, "/api/v1/hostel-beds",
        {"hostel_room_id": room["id"], "bed_number": f"B1{suffix}"},
    )
    assert bed["status"] == "available"

    # Allocate the bed to the first student with a hostel fee.
    alloc = await client.post(
        "/api/v1/hostel-allocations",
        headers=auth_headers,
        json={
            "student_id": student0,
            "hostel_bed_id": bed["id"],
            "allocated_date": "2026-07-01",
            "fee_amount": 1000,
        },
    )
    assert alloc.status_code == 201, alloc.text
    allocation = alloc.json()["data"]
    assert allocation["status"] == "active"

    # The bed is now occupied.
    bed_now = await client.get(
        f"/api/v1/hostel-beds/{bed['id']}", headers=auth_headers
    )
    assert bed_now.status_code == 200
    assert bed_now.json()["data"]["status"] == "occupied"

    # Allocating the same (occupied) bed to another student -> conflict.
    dup_bed = await client.post(
        "/api/v1/hostel-allocations",
        headers=auth_headers,
        json={
            "student_id": student1,
            "hostel_bed_id": bed["id"],
            "allocated_date": "2026-07-01",
            "fee_amount": 1000,
        },
    )
    assert dup_bed.status_code == 409

    # A second free bed cannot go to the already-allocated student -> conflict.
    bed2 = await _create(
        client, auth_headers, "/api/v1/hostel-beds",
        {"hostel_room_id": room["id"], "bed_number": f"B2{suffix}"},
    )
    dup_student = await client.post(
        "/api/v1/hostel-allocations",
        headers=auth_headers,
        json={
            "student_id": student0,
            "hostel_bed_id": bed2["id"],
            "allocated_date": "2026-07-01",
            "fee_amount": 1000,
        },
    )
    assert dup_student.status_code == 409

    # Unified billing raised a StudentFeeAssignment tagged source_module 'hostel'.
    assignments = await client.get(
        f"/api/v1/student-fee-assignments?student_id={student0}",
        headers=auth_headers,
    )
    assert assignments.status_code == 200
    rows = assignments.json()["data"]
    assert any(a["source_module"] == "hostel" for a in rows)

    # Vacate the allocation -> bed freed again.
    vacate = await client.post(
        f"/api/v1/hostel-allocations/{allocation['id']}/vacate",
        headers=auth_headers,
        json={"vacated_date": "2026-08-01"},
    )
    assert vacate.status_code == 200, vacate.text
    assert vacate.json()["data"]["status"] == "vacated"

    bed_after = await client.get(
        f"/api/v1/hostel-beds/{bed['id']}", headers=auth_headers
    )
    assert bed_after.json()["data"]["status"] == "available"


@pytest.mark.asyncio
async def test_hostel_building_create_denied_for_low_priv(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    resp = await client.post(
        "/api/v1/hostel-buildings",
        headers=low_priv_headers,
        json={"name": "X", "code": f"X{uuid.uuid4().hex[:6]}"},
    )
    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "FORBIDDEN"
