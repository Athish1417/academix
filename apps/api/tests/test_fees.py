"""Fee category / structure / concession + assignment billing & payment tests."""
from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_fee_assignment_billing_and_payments(
    client: AsyncClient, auth_headers: dict, base_finance: dict
) -> None:
    student_id = base_finance["students"][0]["id"]
    structure = base_finance["fee_structure"]
    concession = base_finance["concession"]

    # Structure total = sum of item amounts.
    assert structure["total"] == 1000

    # Create the assignment with the 10% concession -> net = 1000 - 100 = 900.
    create = await client.post(
        "/api/v1/student-fee-assignments",
        headers=auth_headers,
        json={
            "student_id": student_id,
            "fee_structure_id": structure["id"],
            "concession_id": concession["id"],
        },
    )
    assert create.status_code == 201, create.text
    assignment = create.json()["data"]
    assignment_id = assignment["id"]
    assert assignment["total_amount"] == 1000
    assert assignment["concession_amount"] == 100
    assert assignment["net_amount"] == 900

    # Record a PARTIAL payment (< net).
    pay1 = await client.post(
        "/api/v1/fee-payments",
        headers=auth_headers,
        json={
            "student_fee_assignment_id": assignment_id,
            "amount": 400,
            "method": "cash",
        },
    )
    assert pay1.status_code == 201, pay1.text

    got = await client.get(
        f"/api/v1/student-fee-assignments/{assignment_id}", headers=auth_headers
    )
    assert got.status_code == 200
    data = got.json()["data"]
    assert data["status"] == "partial"
    assert data["amount_paid"] == 400
    assert data["balance"] == 500  # 900 - 400

    # Record the remainder -> fully paid.
    pay2 = await client.post(
        "/api/v1/fee-payments",
        headers=auth_headers,
        json={
            "student_fee_assignment_id": assignment_id,
            "amount": 500,
            "method": "card",
        },
    )
    assert pay2.status_code == 201, pay2.text
    payment2_id = pay2.json()["data"]["id"]

    got2 = await client.get(
        f"/api/v1/student-fee-assignments/{assignment_id}", headers=auth_headers
    )
    data2 = got2.json()["data"]
    assert data2["status"] == "paid"
    assert data2["balance"] == 0

    # Receipt for the final payment.
    receipt = await client.get(
        f"/api/v1/fee-payments/{payment2_id}/receipt", headers=auth_headers
    )
    assert receipt.status_code == 200, receipt.text
    r = receipt.json()["data"]
    assert r["receipt_number"]
    assert r["amount"] == 500
    assert r["assignment_net"] == 900
    assert r["assignment_paid"] == 900
    assert r["assignment_balance"] == 0


@pytest.mark.asyncio
async def test_fee_category_duplicate_code_conflict(
    client: AsyncClient, auth_headers: dict
) -> None:
    payload = {"name": "Lab Fee", "code": f"FC{uuid.uuid4().hex[:6]}"}
    first = await client.post(
        "/api/v1/fee-categories", headers=auth_headers, json=payload
    )
    assert first.status_code == 201, first.text
    dup = await client.post(
        "/api/v1/fee-categories", headers=auth_headers, json=payload
    )
    assert dup.status_code == 409
    assert dup.json()["error"]["code"] == "CONFLICT"


@pytest.mark.asyncio
async def test_fee_category_create_denied_for_low_priv(
    client: AsyncClient, low_priv_headers: dict
) -> None:
    resp = await client.post(
        "/api/v1/fee-categories",
        headers=low_priv_headers,
        json={"name": "X", "code": f"X{uuid.uuid4().hex[:6]}"},
    )
    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "FORBIDDEN"
