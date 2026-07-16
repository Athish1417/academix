"""Auth flow tests: login, refresh rotation + reuse, me, logout."""
from __future__ import annotations

import pytest
from httpx import AsyncClient

from app.core.config import settings


@pytest.mark.asyncio
async def test_login_success(client: AsyncClient) -> None:
    resp = await client.post(
        "/api/v1/auth/login",
        json={
            "email": settings.SEED_SUPERADMIN_EMAIL,
            "password": settings.SEED_SUPERADMIN_PASSWORD,
        },
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()["data"]
    assert data["access_token"]
    assert data["refresh_token"]
    assert data["token_type"] == "bearer"
    assert data["expires_in"] == settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    assert data["user"]["email"] == settings.SEED_SUPERADMIN_EMAIL
    assert data["user"]["is_super_admin"] is True


@pytest.mark.asyncio
async def test_login_bad_password(client: AsyncClient) -> None:
    resp = await client.post(
        "/api/v1/auth/login",
        json={"email": settings.SEED_SUPERADMIN_EMAIL, "password": "wrong-password"},
    )
    assert resp.status_code == 401
    body = resp.json()
    assert body["error"]["code"] == "UNAUTHORIZED"
    assert body["error"]["request_id"]


@pytest.mark.asyncio
async def test_login_unknown_user(client: AsyncClient) -> None:
    resp = await client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@nowhere.dev", "password": "whatever12"},
    )
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_me_requires_auth(client: AsyncClient) -> None:
    resp = await client.get("/api/v1/auth/me")
    assert resp.status_code == 401
    assert resp.json()["error"]["code"] == "UNAUTHORIZED"


@pytest.mark.asyncio
async def test_me_returns_user(client: AsyncClient, auth_headers: dict) -> None:
    resp = await client.get("/api/v1/auth/me", headers=auth_headers)
    assert resp.status_code == 200
    user = resp.json()["data"]
    assert user["email"] == settings.SEED_SUPERADMIN_EMAIL
    assert "roles" in user
    assert "permissions" in user


@pytest.mark.asyncio
async def test_refresh_rotation_and_reuse_detection(
    client: AsyncClient, superadmin_tokens: dict
) -> None:
    old_refresh = superadmin_tokens["refresh_token"]

    # Rotate once -> new tokens, old one now revoked.
    resp = await client.post(
        "/api/v1/auth/refresh", json={"refresh_token": old_refresh}
    )
    assert resp.status_code == 200, resp.text
    new_refresh = resp.json()["data"]["refresh_token"]
    assert new_refresh != old_refresh

    # Reusing the old (now revoked) refresh token must fail.
    reuse = await client.post(
        "/api/v1/auth/refresh", json={"refresh_token": old_refresh}
    )
    assert reuse.status_code == 401

    # And reuse detection should have revoked the whole family, so the new one
    # is also invalidated.
    followup = await client.post(
        "/api/v1/auth/refresh", json={"refresh_token": new_refresh}
    )
    assert followup.status_code == 401


@pytest.mark.asyncio
async def test_logout_revokes_refresh(client: AsyncClient) -> None:
    login = await client.post(
        "/api/v1/auth/login",
        json={
            "email": settings.SEED_SUPERADMIN_EMAIL,
            "password": settings.SEED_SUPERADMIN_PASSWORD,
        },
    )
    refresh = login.json()["data"]["refresh_token"]

    logout = await client.post("/api/v1/auth/logout", json={"refresh_token": refresh})
    assert logout.status_code == 204

    after = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh})
    assert after.status_code == 401
