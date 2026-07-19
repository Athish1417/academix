"""Transport assignment tests: assign/cancel, active guard, unified billing, RBAC."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


async def _create(client: AsyncClient, headers: dict, path: str, payload: dict) -> dict:
    resp = await client.post(path, headers=headers, json=payload)
    assert resp.status_code == 201, resp.text
    return resp.json()["data"]


@pytest.mark.asyncio
async def test_transport_assignment_lifecycle_and_billing(
    client: AsyncClient, auth_headers: dict, base_operations: dict
) -> None:
    suffix = uuid.uuid4().hex[:6]
    student0 = base_operations["students"][0]["id"]

    vehicle = await _create(
        client, auth_headers, "/api/v1/vehicles",
        {"registration_number": f"REG{suffix}", "capacity": 40},
    )
    driver = await _create(
        client, auth_headers, "/api/v1/drivers",
        {"name": "Bob Driver", "license_number": f"LIC{suffix}"},
    )
    route = await _create(
        client, auth_headers, "/api/v1/routes",
        {
            "name": "North Route",
            "code": f"RT{suffix}",
            "fare": 500,
            "vehicle_id": vehicle["id"],
        },
    )
    stop = await _create(
        client, auth_headers, "/api/v1/route-stops",
        {"route_id": route["id"], "name": "Main Gate", "sequence": 1},
    )
    assert driver["id"]

    assign = await client.post(
        "/api/v1/transport-assignments",
        headers=auth_headers,
        json={
            "student_id": student0,
            "route_id": route["id"],
            "route_stop_id": stop["id"],
            "fee_amount": 500,
        },
    )
    assert assign.status_code == 201, assign.text
    assignment = assign.json()["data"]
    assert assignment["status"] == "active"

    # A second active assignment for the same student -> conflict.
    dup = await client.post(
        "/api/v1/transport-assignments",
        headers=auth_headers,
        json={
            "student_id": student0,
            "route_id": route["id"],
            "route_stop_id": stop["id"],
            "fee_amount": 500,
        },
    )
    assert dup.status_code == 409

    # Unified billing raised a StudentFeeAssignment tagged source_module 'transport'.
    assignments = await client.get(
        f"/api/v1/student-fee-assignments?student_id={student0}",
        headers=auth_headers,
    )
    assert assignments.status_code == 200
    rows = assignments.json()["data"]
    assert any(a["source_module"] == "transport" for a in rows)

    # Cancel the assignment.
    cancel = await client.post(
        f"/api/v1/transport-assignments/{assignment['id']}/cancel",
        headers=auth_headers,
        json={"end_date": "2026-08-01"},
    )
    assert cancel.status_code == 200, cancel.text
    assert cancel.json()["data"]["status"] == "cancelled"


@pytest.mark.asyncio
async def test_route_duplicate_code_conflict(
    client: AsyncClient, auth_headers: dict
) -> None:
    payload = {"name": "Dup Route", "code": f"RT{uuid.uuid4().hex[:6]}", "fare": 100}
    first = await client.post("/api/v1/routes", headers=auth_headers, json=payload)
    assert first.status_code == 201, first.text
    dup = await client.post("/api/v1/routes", headers=auth_headers, json=payload)
    assert dup.status_code == 409


@pytest.mark.asyncio
async def test_vehicle_create_denied_for_low_priv(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    resp = await client.post(
        "/api/v1/vehicles",
        headers=low_priv_headers,
        json={"registration_number": f"X{uuid.uuid4().hex[:6]}"},
    )
    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "FORBIDDEN"
