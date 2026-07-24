"""Pytest fixtures: fresh temp-file SQLite DB seeded once per session."""
from __future__ import annotations

import os
import tempfile
import uuid
from collections.abc import AsyncGenerator

import pytest
import pytest_asyncio

# Point the app at an isolated temp SQLite DB BEFORE app modules import settings.
_TMP_DB_FD, _TMP_DB_PATH = tempfile.mkstemp(suffix=".db", prefix="academix_test_")
os.close(_TMP_DB_FD)
os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{_TMP_DB_PATH}"
os.environ["JWT_SECRET"] = "test-secret-key-for-pytest-only"
os.environ["ENVIRONMENT"] = "test"

from httpx import ASGITransport, AsyncClient  # noqa: E402

from app.core.config import settings  # noqa: E402
from app.database.base import Base  # noqa: E402
from app.database.seed import run_seed  # noqa: E402
from app.database.session import AsyncSessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models.user import User  # noqa: E402
from app.repositories.user_repo import UserRepository  # noqa: E402
from app.services.user_service import UserService  # noqa: E402
from app.schemas.user import UserCreate  # noqa: E402
from sqlalchemy import select  # noqa: E402


@pytest_asyncio.fixture(scope="session", autouse=True)
async def _prepare_database() -> AsyncGenerator[None, None]:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await run_seed(create_tables=True)
    yield
    await engine.dispose()
    try:
        os.remove(_TMP_DB_PATH)
    except OSError:
        pass


@pytest_asyncio.fixture
async def client() -> AsyncGenerator[AsyncClient, None]:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


async def _login(client: AsyncClient, email: str, password: str) -> dict:
    resp = await client.post(
        "/api/v1/auth/login", json={"email": email, "password": password}
    )
    assert resp.status_code == 200, resp.text
    return resp.json()["data"]


@pytest_asyncio.fixture
async def superadmin_tokens(client: AsyncClient) -> dict:
    return await _login(
        client, settings.SEED_SUPERADMIN_EMAIL, settings.SEED_SUPERADMIN_PASSWORD
    )


@pytest_asyncio.fixture
async def auth_headers(superadmin_tokens: dict) -> dict:
    return {"Authorization": f"Bearer {superadmin_tokens['access_token']}"}


@pytest_asyncio.fixture
async def demo_institution_id() -> uuid.UUID:
    async with AsyncSessionLocal() as db:
        user = (
            await db.execute(
                select(User).where(User.email == settings.SEED_SUPERADMIN_EMAIL)
            )
        ).scalar_one()
        return user.institution_id


@pytest_asyncio.fixture
async def low_priv_user(demo_institution_id: uuid.UUID) -> dict:
    """A teacher-role user (only dashboard:read) for permission-denied tests."""
    email = f"teacher_{uuid.uuid4().hex[:8]}@academix.dev"
    password = "Teacher@123"
    async with AsyncSessionLocal() as db:
        # Find the teacher role id.
        from app.models.role import Role

        role = (
            await db.execute(
                select(Role).where(
                    Role.institution_id == demo_institution_id,
                    Role.name == "teacher",
                )
            )
        ).scalar_one()
        service = UserService(db)
        actor = (
            await db.execute(
                select(User).where(User.email == settings.SEED_SUPERADMIN_EMAIL)
            )
        ).scalar_one()
        await service.create_user(
            UserCreate(
                email=email,
                full_name="Test Teacher",
                password=password,
                role_ids=[role.id],
                is_active=True,
            ),
            institution_id=demo_institution_id,
            actor_id=actor.id,
        )
        await db.commit()
    return {"email": email, "password": password}


@pytest_asyncio.fixture
async def low_priv_headers(client: AsyncClient, low_priv_user: dict) -> dict:
    tokens = await _login(client, low_priv_user["email"], low_priv_user["password"])
    return {"Authorization": f"Bearer {tokens['access_token']}"}


@pytest_asyncio.fixture
async def base_academics(client: AsyncClient, auth_headers: dict) -> dict:
    """Create a department, program, subject and teacher for FK-dependent tests."""
    suffix = uuid.uuid4().hex[:6]

    async def _create(path: str, payload: dict) -> dict:
        resp = await client.post(path, headers=auth_headers, json=payload)
        assert resp.status_code == 201, resp.text
        return resp.json()["data"]

    dept = await _create(
        "/api/v1/departments", {"name": f"Science {suffix}", "code": f"SCI{suffix}"}
    )
    program = await _create(
        "/api/v1/programs",
        {
            "name": "Grade 10",
            "code": f"G10{suffix}",
            "level": "secondary",
            "department_id": dept["id"],
        },
    )
    subject = await _create(
        "/api/v1/subjects",
        {"name": "Mathematics", "code": f"MATH{suffix}", "department_id": dept["id"]},
    )
    teacher = await _create(
        "/api/v1/teachers",
        {
            "employee_code": f"EMP{suffix}",
            "first_name": "John",
            "last_name": "Teach",
            "department_id": dept["id"],
        },
    )
    return {
        "suffix": suffix,
        "department": dept,
        "program": program,
        "subject": subject,
        "teacher": teacher,
    }


@pytest_asyncio.fixture
async def base_operations(
    client: AsyncClient, auth_headers: dict, base_academics: dict
) -> dict:
    """Phase 3 scaffolding: year, room, section, students, exam + schedule."""
    suffix = base_academics["suffix"]
    program_id = base_academics["program"]["id"]
    subject_id = base_academics["subject"]["id"]

    async def _create(path: str, payload: dict) -> dict:
        resp = await client.post(path, headers=auth_headers, json=payload)
        assert resp.status_code == 201, resp.text
        return resp.json()["data"]

    year = await _create(
        "/api/v1/academic-years",
        {
            "name": f"AY{suffix}",
            "start_date": "2026-06-01",
            "end_date": "2027-04-30",
            "is_current": True,
        },
    )
    room = await _create(
        "/api/v1/rooms", {"name": "Room 1", "code": f"R{suffix}", "capacity": 40}
    )
    section = await _create(
        "/api/v1/sections",
        {
            "name": "A",
            "code": f"SEC{suffix}",
            "program_id": program_id,
            "academic_year_id": year["id"],
            "class_teacher_id": base_academics["teacher"]["id"],
            "room_id": room["id"],
        },
    )
    students = []
    for i in range(2):
        students.append(
            await _create(
                "/api/v1/students",
                {
                    "admission_number": f"ADM{suffix}{i}",
                    "first_name": f"Stu{i}",
                    "last_name": "Test",
                    "program_id": program_id,
                    "section_id": section["id"],
                },
            )
        )
    exam_type = await _create(
        "/api/v1/exam-types", {"name": "Midterm", "code": f"MT{suffix}"}
    )
    grade_scale = await _create(
        "/api/v1/grade-scales",
        {
            "name": "Standard",
            "code": f"GS{suffix}",
            "is_default": True,
            "bands": [
                {"grade": "A", "min_percent": 80, "max_percent": 100, "grade_point": 4.0},
                {"grade": "B", "min_percent": 60, "max_percent": 79.99, "grade_point": 3.0},
                {"grade": "C", "min_percent": 33, "max_percent": 59.99, "grade_point": 2.0},
                {"grade": "F", "min_percent": 0, "max_percent": 32.99, "grade_point": 0.0},
            ],
        },
    )
    exam = await _create(
        "/api/v1/exams",
        {
            "name": "Midterm 2026",
            "code": f"EX{suffix}",
            "exam_type_id": exam_type["id"],
            "academic_year_id": year["id"],
            "program_id": program_id,
            "grade_scale_id": grade_scale["id"],
            "status": "scheduled",
        },
    )
    schedule = await _create(
        "/api/v1/exam-schedules",
        {
            "exam_id": exam["id"],
            "section_id": section["id"],
            "subject_id": subject_id,
            "max_marks": 100,
            "pass_marks": 33,
        },
    )
    return {
        **base_academics,
        "year": year,
        "room": room,
        "section": section,
        "students": students,
        "exam_type": exam_type,
        "grade_scale": grade_scale,
        "exam": exam,
        "schedule": schedule,
    }


@pytest_asyncio.fixture
async def base_finance(
    client: AsyncClient, auth_headers: dict, base_operations: dict
) -> dict:
    """Phase 4 finance scaffolding: fee category, fee structure (1000) + concession (10%)."""
    suffix = uuid.uuid4().hex[:6]

    async def _create(path: str, payload: dict) -> dict:
        resp = await client.post(path, headers=auth_headers, json=payload)
        assert resp.status_code == 201, resp.text
        return resp.json()["data"]

    category = await _create(
        "/api/v1/fee-categories",
        {"name": "Tuition", "code": f"FC{suffix}", "category_type": "tuition"},
    )
    structure = await _create(
        "/api/v1/fee-structures",
        {
            "name": "Annual Fee",
            "code": f"FS{suffix}",
            "program_id": base_operations["program"]["id"],
            "academic_year_id": base_operations["year"]["id"],
            "items": [
                {
                    "fee_category_id": category["id"],
                    "amount": 1000,
                    "label": "Tuition fee",
                }
            ],
        },
    )
    concession = await _create(
        "/api/v1/concessions",
        {
            "name": "Sibling Discount",
            "code": f"CN{suffix}",
            "concession_type": "percentage",
            "value": 10,
        },
    )
    return {
        **base_operations,
        "finance_suffix": suffix,
        "fee_category": category,
        "fee_structure": structure,
        "concession": concession,
    }
