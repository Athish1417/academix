"""Academic year / term / calendar event tests."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_academic_year_crud_and_single_current(
    client: AsyncClient, auth_headers: dict
) -> None:
    s = uuid.uuid4().hex[:6]
    y1 = await client.post(
        "/api/v1/academic-years",
        headers=auth_headers,
        json={"name": f"Y1{s}", "start_date": "2025-06-01", "end_date": "2026-04-30", "is_current": True},
    )
    assert y1.status_code == 201, y1.text
    y1_id = y1.json()["data"]["id"]

    y2 = await client.post(
        "/api/v1/academic-years",
        headers=auth_headers,
        json={"name": f"Y2{s}", "start_date": "2026-06-01", "end_date": "2027-04-30", "is_current": True},
    )
    assert y2.status_code == 201
    y2_id = y2.json()["data"]["id"]

    # Setting y2 current must have cleared y1.
    g1 = await client.get(f"/api/v1/academic-years/{y1_id}", headers=auth_headers)
    assert g1.json()["data"]["is_current"] is False
    g2 = await client.get(f"/api/v1/academic-years/{y2_id}", headers=auth_headers)
    assert g2.json()["data"]["is_current"] is True


@pytest.mark.asyncio
async def test_academic_year_invalid_dates(
    client: AsyncClient, auth_headers: dict
) -> None:
    s = uuid.uuid4().hex[:6]
    resp = await client.post(
        "/api/v1/academic-years",
        headers=auth_headers,
        json={"name": f"Bad{s}", "start_date": "2026-06-01", "end_date": "2026-01-01"},
    )
    assert resp.status_code == 409


async def _make_year(client: AsyncClient, headers: dict, **overrides) -> dict:
    s = uuid.uuid4().hex[:6]
    payload = {
        "name": f"AY{s}",
        "start_date": "2026-06-01",
        "end_date": "2027-04-30",
        **overrides,
    }
    resp = await client.post("/api/v1/academic-years", headers=headers, json=payload)
    assert resp.status_code == 201, resp.text
    return resp.json()["data"]


@pytest.mark.asyncio
async def test_academic_year_code_description_and_duplicate_name(
    client: AsyncClient, auth_headers: dict
) -> None:
    year = await _make_year(
        client, auth_headers, code="AY-26", description="Session 2026-27"
    )
    assert year["code"] == "AY-26"
    assert year["description"] == "Session 2026-27"

    dup = await client.post(
        "/api/v1/academic-years",
        headers=auth_headers,
        json={
            "name": year["name"],
            "start_date": "2027-06-01",
            "end_date": "2028-04-30",
        },
    )
    assert dup.status_code == 409
    assert dup.json()["error"]["code"] == "CONFLICT"


@pytest.mark.asyncio
async def test_academic_year_activate_deactivate_and_set_current(
    client: AsyncClient, auth_headers: dict
) -> None:
    y1 = await _make_year(client, auth_headers)
    y2 = await _make_year(client, auth_headers)

    # set-current on y1, then y2 -> only y2 current.
    assert (
        await client.post(
            f"/api/v1/academic-years/{y1['id']}/set-current", headers=auth_headers
        )
    ).json()["data"]["is_current"] is True
    r2 = await client.post(
        f"/api/v1/academic-years/{y2['id']}/set-current", headers=auth_headers
    )
    assert r2.json()["data"]["is_current"] is True
    g1 = await client.get(f"/api/v1/academic-years/{y1['id']}", headers=auth_headers)
    assert g1.json()["data"]["is_current"] is False

    # Deactivating the current year clears its current flag.
    off = await client.post(
        f"/api/v1/academic-years/{y2['id']}/deactivate", headers=auth_headers
    )
    assert off.json()["data"]["is_active"] is False
    assert off.json()["data"]["is_current"] is False
    on = await client.post(
        f"/api/v1/academic-years/{y2['id']}/activate", headers=auth_headers
    )
    assert on.json()["data"]["is_active"] is True


@pytest.mark.asyncio
async def test_academic_year_soft_delete_then_restore(
    client: AsyncClient, auth_headers: dict
) -> None:
    year = await _make_year(client, auth_headers)
    yid = year["id"]

    assert (
        await client.delete(f"/api/v1/academic-years/{yid}", headers=auth_headers)
    ).status_code == 204
    default = await client.get(
        "/api/v1/academic-years?page_size=100", headers=auth_headers
    )
    assert yid not in {y["id"] for y in default.json()["data"]}
    deleted = await client.get(
        "/api/v1/academic-years?deleted=true&page_size=100", headers=auth_headers
    )
    assert yid in {y["id"] for y in deleted.json()["data"]}

    restore = await client.post(
        f"/api/v1/academic-years/{yid}/restore", headers=auth_headers
    )
    assert restore.status_code == 200
    assert restore.json()["data"]["is_active"] is True
    assert (
        await client.get(f"/api/v1/academic-years/{yid}", headers=auth_headers)
    ).status_code == 200

    again = await client.post(
        f"/api/v1/academic-years/{yid}/restore", headers=auth_headers
    )
    assert again.status_code == 409


@pytest.mark.asyncio
async def test_academic_year_manage_denied_for_low_priv(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    # Teacher role has calendar:read but not calendar:create.
    resp = await client.post(
        "/api/v1/academic-years",
        headers=low_priv_headers,
        json={"name": "Nope", "start_date": "2026-06-01", "end_date": "2027-04-30"},
    )
    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "FORBIDDEN"


@pytest.mark.asyncio
async def test_term_and_calendar_event(
    client: AsyncClient, auth_headers: dict
) -> None:
    s = uuid.uuid4().hex[:6]
    year = (
        await client.post(
            "/api/v1/academic-years",
            headers=auth_headers,
            json={"name": f"YT{s}", "start_date": "2026-06-01", "end_date": "2027-04-30"},
        )
    ).json()["data"]

    term = await client.post(
        "/api/v1/terms",
        headers=auth_headers,
        json={"name": "Term 1", "academic_year_id": year["id"], "term_order": 1},
    )
    assert term.status_code == 201, term.text
    assert term.json()["data"]["academic_year"]["id"] == year["id"]

    event = await client.post(
        "/api/v1/calendar-events",
        headers=auth_headers,
        json={
            "title": "Founders Day",
            "event_type": "holiday",
            "start_date": "2026-09-01",
            "is_holiday": True,
            "academic_year_id": year["id"],
        },
    )
    assert event.status_code == 201, event.text
    assert event.json()["data"]["is_holiday"] is True


@pytest.mark.asyncio
async def test_calendar_create_denied_for_low_priv(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    resp = await client.post(
        "/api/v1/calendar-events",
        headers=low_priv_headers,
        json={"title": "X", "start_date": "2026-01-01"},
    )
    assert resp.status_code == 403
