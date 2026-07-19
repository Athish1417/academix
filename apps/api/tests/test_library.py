"""Library circulation tests: issue/return, overdue fines, dashboard, RBAC."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


async def _create(client: AsyncClient, headers: dict, path: str, payload: dict) -> dict:
    resp = await client.post(path, headers=headers, json=payload)
    assert resp.status_code == 201, resp.text
    return resp.json()["data"]


@pytest.mark.asyncio
async def test_library_issue_return_and_dashboard(
    client: AsyncClient, auth_headers: dict, base_operations: dict
) -> None:
    suffix = uuid.uuid4().hex[:6]
    student_id = base_operations["students"][0]["id"]

    category = await _create(
        client, auth_headers, "/api/v1/book-categories",
        {"name": "Fiction", "code": f"BC{suffix}"},
    )
    author = await _create(
        client, auth_headers, "/api/v1/authors", {"name": "Jane Author"}
    )
    publisher = await _create(
        client, auth_headers, "/api/v1/publishers", {"name": "Acme Press"}
    )
    book = await _create(
        client, auth_headers, "/api/v1/books",
        {
            "title": "A Test Book",
            "book_category_id": category["id"],
            "publisher_id": publisher["id"],
            "author_ids": [author["id"]],
        },
    )
    copy = await _create(
        client, auth_headers, "/api/v1/book-copies",
        {"book_id": book["id"], "accession_number": f"ACC{suffix}"},
    )
    assert copy["status"] == "available"

    # Issue the copy with a due date well in the past -> overdue on return.
    issue = await client.post(
        "/api/v1/book-issues/issue",
        headers=auth_headers,
        json={
            "book_copy_id": copy["id"],
            "student_id": student_id,
            "due_date": "2020-01-01",
            "fine_per_day": 5,
        },
    )
    assert issue.status_code == 201, issue.text
    issue_data = issue.json()["data"]
    issue_id = issue_data["id"]
    assert issue_data["status"] == "issued"

    # No available copy remains for this book -> conflict.
    again = await client.post(
        "/api/v1/book-issues/issue",
        headers=auth_headers,
        json={
            "book_id": book["id"],
            "student_id": student_id,
            "due_date": "2020-01-01",
            "fine_per_day": 5,
        },
    )
    assert again.status_code == 409

    # Return the book -> overdue fine accrues.
    ret = await client.post(
        f"/api/v1/book-issues/{issue_id}/return",
        headers=auth_headers,
        json={},
    )
    assert ret.status_code == 200, ret.text
    ret_data = ret.json()["data"]
    assert ret_data["status"] == "returned"
    assert ret_data["fine_amount"] > 0

    # Dashboard exposes aggregate counts.
    dash = await client.get("/api/v1/library/dashboard", headers=auth_headers)
    assert dash.status_code == 200, dash.text
    d = dash.json()["data"]
    assert d["total_books"] >= 1
    assert d["total_copies"] >= 1
    for key in ("available", "issued", "overdue", "reservations"):
        assert key in d


@pytest.mark.asyncio
async def test_book_copy_duplicate_accession_conflict(
    client: AsyncClient, auth_headers: dict
) -> None:
    suffix = uuid.uuid4().hex[:6]
    book = await _create(
        client, auth_headers, "/api/v1/books", {"title": f"Dup {suffix}"}
    )
    payload = {"book_id": book["id"], "accession_number": f"DUP{suffix}"}
    first = await client.post(
        "/api/v1/book-copies", headers=auth_headers, json=payload
    )
    assert first.status_code == 201, first.text
    dup = await client.post(
        "/api/v1/book-copies", headers=auth_headers, json=payload
    )
    assert dup.status_code == 409


@pytest.mark.asyncio
async def test_book_create_denied_for_low_priv(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    resp = await client.post(
        "/api/v1/books", headers=low_priv_headers, json={"title": "Nope"}
    )
    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "FORBIDDEN"
