"""Inventory tests: asset allocation/return, maintenance lifecycle, dashboard, RBAC."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


async def _create(client: AsyncClient, headers: dict, path: str, payload: dict) -> dict:
    resp = await client.post(path, headers=headers, json=payload)
    assert resp.status_code == 201, resp.text
    return resp.json()["data"]


@pytest.mark.asyncio
async def test_asset_allocation_and_maintenance_lifecycle(
    client: AsyncClient, auth_headers: dict
) -> None:
    suffix = uuid.uuid4().hex[:6]

    category = await _create(
        client, auth_headers, "/api/v1/asset-categories",
        {"name": "Furniture", "code": f"AC{suffix}"},
    )
    vendor = await _create(
        client, auth_headers, "/api/v1/vendors",
        {"name": "Office Supplies Co", "code": f"VN{suffix}"},
    )
    asset = await _create(
        client, auth_headers, "/api/v1/assets",
        {
            "name": "Wooden Desk",
            "asset_tag": f"AT{suffix}",
            "asset_category_id": category["id"],
            "vendor_id": vendor["id"],
            "cost": 250,
        },
    )
    assert asset["status"] == "available"

    # Allocate the asset -> status 'issued'.
    alloc = await client.post(
        "/api/v1/asset-allocations",
        headers=auth_headers,
        json={"asset_id": asset["id"], "allocated_to_name": "Room 12"},
    )
    assert alloc.status_code == 201, alloc.text
    allocation = alloc.json()["data"]

    got = await client.get(f"/api/v1/assets/{asset['id']}", headers=auth_headers)
    assert got.json()["data"]["status"] == "issued"

    # Return the asset -> status 'available'.
    ret = await client.post(
        f"/api/v1/asset-allocations/{allocation['id']}/return",
        headers=auth_headers,
        json={},
    )
    assert ret.status_code == 200, ret.text
    assert ret.json()["data"]["status"] == "returned"

    got2 = await client.get(f"/api/v1/assets/{asset['id']}", headers=auth_headers)
    assert got2.json()["data"]["status"] == "available"

    # Open a maintenance record (in progress) -> asset 'maintenance'.
    maint = await client.post(
        "/api/v1/asset-maintenance",
        headers=auth_headers,
        json={
            "asset_id": asset["id"],
            "status": "in_progress",
            "description": "Refinish surface",
        },
    )
    assert maint.status_code == 201, maint.text
    maintenance = maint.json()["data"]

    got3 = await client.get(f"/api/v1/assets/{asset['id']}", headers=auth_headers)
    assert got3.json()["data"]["status"] == "maintenance"

    # Complete maintenance -> asset back to 'available'.
    complete = await client.post(
        f"/api/v1/asset-maintenance/{maintenance['id']}/complete",
        headers=auth_headers,
    )
    assert complete.status_code == 200, complete.text
    assert complete.json()["data"]["status"] == "completed"

    got4 = await client.get(f"/api/v1/assets/{asset['id']}", headers=auth_headers)
    assert got4.json()["data"]["status"] == "available"

    # Dashboard exposes aggregate counts.
    dash = await client.get("/api/v1/inventory/dashboard", headers=auth_headers)
    assert dash.status_code == 200, dash.text
    d = dash.json()["data"]
    assert d["total_assets"] >= 1
    for key in ("available", "issued", "damaged", "maintenance", "disposed", "total_value"):
        assert key in d


@pytest.mark.asyncio
async def test_asset_duplicate_tag_conflict(
    client: AsyncClient, auth_headers: dict
) -> None:
    payload = {"name": "Dup Asset", "asset_tag": f"AT{uuid.uuid4().hex[:6]}"}
    first = await client.post("/api/v1/assets", headers=auth_headers, json=payload)
    assert first.status_code == 201, first.text
    dup = await client.post("/api/v1/assets", headers=auth_headers, json=payload)
    assert dup.status_code == 409


@pytest.mark.asyncio
async def test_asset_create_denied_for_low_priv(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    resp = await client.post(
        "/api/v1/assets",
        headers=low_priv_headers,
        json={"name": "X", "asset_tag": f"X{uuid.uuid4().hex[:6]}"},
    )
    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "FORBIDDEN"
