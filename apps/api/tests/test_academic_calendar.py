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
