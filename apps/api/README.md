# Academix API — Phase 1 (Foundation)

Production-quality FastAPI backend for the Academix School ERP. Implements the
Phase-1 foundation: authentication (JWT access + rotating refresh), DB-driven
RBAC (14 roles, permission catalog), multi-tenant (institution) scoping, user &
role management, standardized response envelopes, audit logging, and structured
logging.

Architecture is strictly layered: **router → service → repository → model**.
Routers do HTTP only; services hold business logic; repositories do data access;
models are ORM.

## Stack

- FastAPI, SQLAlchemy 2.0 (async), Pydantic v2, Alembic
- `python-jose` (JWT), `passlib[bcrypt]` (password hashing), `pydantic-settings`
- SQLite (async, dev default) — Postgres-compatible via `DATABASE_URL` override
- pytest + httpx `AsyncClient` for tests

## Requirements

- Python 3.10+
- Windows / PowerShell (commands below), macOS/Linux work with the equivalent venv activation.

## Setup (Windows PowerShell)

```powershell
cd apps\api

# 1. Create & populate the virtual environment
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

# 2. Configure environment
Copy-Item .env.example .env
#   edit .env and set a strong JWT_SECRET before any real deployment

# 3. Seed the database (idempotent — safe to re-run)
.\.venv\Scripts\python.exe -m app.database.seed

# 4. Run the API
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

API is served at `http://127.0.0.1:8000`.
Interactive docs: `http://127.0.0.1:8000/docs`.

### Seeded login (dev only — change on first deploy)

```
email:    super_admin@academix.dev
password: Academix@123
```

Belongs to the demo institution **Academix Demo School**.

## Database migrations (Alembic)

The seeder calls `metadata.create_all` for a zero-config dev path, so you can run
without Alembic. For real deployments use migrations:

```powershell
# generate the initial migration (already generated once during build)
.\.venv\Scripts\python.exe -m alembic revision --autogenerate -m "initial"

# apply migrations
.\.venv\Scripts\python.exe -m alembic upgrade head
```

`migrations/env.py` is async and reads `DATABASE_URL` from app settings.

## Postgres

Set `DATABASE_URL` in `.env`:

```
DATABASE_URL=postgresql+asyncpg://user:password@localhost:5432/academix
```

Models use dialect-portable types (`Uuid`, `DateTime(timezone=True)`), so the same
code runs on SQLite and Postgres.

## Tests

```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

Tests run against an isolated temp SQLite database seeded fresh per session and
cover: login success/failure, refresh rotation + reuse detection, `/auth/me`,
permission-denied (403), user CRUD, duplicate-email 409, role CRUD, system-role /
last-super-admin delete guards, and the health endpoint.

## Response envelopes

Success (single): `{ "data": {...} }`
Success (list):   `{ "data": [...], "meta": { "page", "page_size", "total", "total_pages" } }`
Error:            `{ "error": { "code", "message", "details", "request_id" } }`

Error codes: `VALIDATION_ERROR` (422), `UNAUTHORIZED` (401), `FORBIDDEN` (403),
`NOT_FOUND` (404), `CONFLICT` (409), `RATE_LIMITED` (429), `INTERNAL` (500).

## Endpoints (Phase 1)

| Method | Path | Permission | Notes |
|---|---|---|---|
| GET  | `/health` | public | service + DB health |
| GET  | `/api/v1/meta/health` | public | same, under v1 |
| POST | `/api/v1/auth/login` | public | returns access + refresh + user |
| POST | `/api/v1/auth/refresh` | public | rotates refresh token |
| POST | `/api/v1/auth/logout` | public | revokes refresh token (204) |
| GET  | `/api/v1/auth/me` | auth | current user + roles + permissions |
| GET  | `/api/v1/users` | `user:read` | paginated; `role`, `is_active`, `search` |
| POST | `/api/v1/users` | `user:create` | 201; 409 on duplicate email |
| GET  | `/api/v1/users/{id}` | `user:read` | |
| PATCH| `/api/v1/users/{id}` | `user:update` | |
| POST | `/api/v1/users/{id}/reset-password` | `user:update` | 204 |
| DELETE | `/api/v1/users/{id}` | `user:delete` | soft delete; guards self / last super admin |
| GET  | `/api/v1/roles` | `role:read` | paginated with `user_count` |
| POST | `/api/v1/roles` | `role:create` | 201; 409 on duplicate name |
| GET  | `/api/v1/roles/{id}` | `role:read` | full permissions list |
| PATCH| `/api/v1/roles/{id}` | `role:update` | system role `name` immutable |
| DELETE | `/api/v1/roles/{id}` | `role:delete` | 409 if system or assigned |
| GET  | `/api/v1/permissions` | `role:read` | flat permission catalog |
| GET  | `/api/v1/meta/enums` | auth | roles + permissions for client bootstrap |

## Endpoints (Phase 2 — Academics)

Each of the 8 resources exposes standard CRUD (`GET` list, `POST`, `GET/{id}`, `PATCH/{id}`,
`DELETE/{id}`) gated by `<resource>:{read,create,update,delete}`. See
[`../../docs/API_CONTRACT.md`](../../docs/API_CONTRACT.md) for full request/response shapes.

| Resource | Base path | Notable rules |
|---|---|---|
| Departments | `/api/v1/departments` | delete 409 if it has subjects/programs/teachers |
| Programs | `/api/v1/programs` | delete 409 if it has courses; `level` enum |
| Subjects | `/api/v1/subjects` | delete 409 if used by courses |
| Courses | `/api/v1/courses` | FK program+subject; `teacher_ids` M2M |
| Teachers | `/api/v1/teachers` | unique `employee_code`; `status` enum |
| Parents | `/api/v1/parents` | `student_ids` links |
| Students | `/api/v1/students` | unique `admission_number`; `parent_ids` links |
| Admissions | `/api/v1/admissions` | + `/review /approve /reject /cancel /enroll` (`admission:update`); enroll creates a Student |
| Meta | `/api/v1/academics/meta/enums` | enum choices for client dropdowns |

## Endpoints (Phase 3 — Academic Operations)

Standard CRUD per resource plus the special endpoints below. See
[`../../docs/API_CONTRACT.md`](../../docs/API_CONTRACT.md) for full shapes.

| Area | Base path(s) | Permission | Notable |
|---|---|---|---|
| Academic calendar | `/academic-years`, `/terms`, `/calendar-events` | `calendar:*` | one current year at a time |
| Rooms | `/rooms` | `room:*` | unique code; `room_type` enum |
| Sections | `/sections` | `section:*` | class group; FK program/year/teacher/room |
| Timetable | `/timetable-slots` | `timetable:*` | **409 on section/teacher/room conflict** |
| Attendance | `/attendance`, `/attendance/bulk`, `/attendance/summary` | `attendance:*` | daily / subject-wise / teacher-wise; bulk upsert |
| Exams | `/exam-types`, `/grade-scales`, `/exams`, `/exam-schedules` | `exam:*` | grade scale = bands; per-subject schedules |
| Marks | `/marks`, `/marks/bulk`, `/marks/report/{exam}/{student}` | `mark:*` | grade computed from scale; report card |
| Meta | `/operations/meta/enums` | auth | enum choices |

## Endpoints (Phase 4 — Administration & Finance)

Fine-grained RBAC (22 resources). See [`../../docs/API_CONTRACT.md`](../../docs/API_CONTRACT.md).

| Area | Base path(s) | Notable |
|---|---|---|
| Fees | `/fee-categories`, `/fee-structures`, `/concessions`, `/student-fee-assignments`, `/fee-payments` | partial payments; computed balance/fine; `/{id}/receipt` |
| Library | `/book-categories`, `/authors`, `/publishers`, `/books`, `/book-copies`, `/book-issues/*`, `/book-reservations` | issue **409** if unavailable; return fine; `/library/dashboard` |
| Hostel | `/hostel-buildings`, `/hostel-floors`, `/hostel-rooms`, `/hostel-beds`, `/hostel-allocations/*` | overbooking **409**; one active/student; vacate |
| Transport | `/vehicles`, `/drivers`, `/routes`, `/route-stops`, `/transport-assignments/*` | duplicate active **409**; cancel |
| Inventory | `/asset-categories`, `/vendors`, `/assets`, `/purchase-records`, `/asset-allocations/*`, `/asset-maintenance/*` | status machine; `/inventory/dashboard` |
| Billing | hostel/transport charges → `StudentFeeAssignment` (`source_module`) | unified ledger |

## RBAC

- Passwords hashed with bcrypt.
- Access JWT (15 min) carries `sub` (user id), `institution_id`, `is_super_admin`.
- Refresh JWT (7 days) is rotated on every use; reuse of a revoked token revokes
  the whole token family.
- `require_permission(code)`: super admin bypasses; otherwise the union of the
  user's role permissions must include the code, else `403 FORBIDDEN`.
- Every domain query is scoped by `institution_id` and `deleted_at IS NULL`.

## Project layout

```
app/
  core/        config, security, exceptions, logging, pagination
  database/    base (mixins), session, seed
  models/      institution, user, role, permission, associations,
               refresh_token, audit_log, activity_history
  schemas/     common (envelopes), auth, user, role, permission
  repositories/ base (generic async CRUD), user_repo, role_repo, permission_repo
  services/    auth_service, user_service, role_service
  auth/        deps (get_current_user, require_permission, get_tenant_id), tokens
  middleware/  request_id, error_handler, audit
  api/v1/      auth, users, roles, health (+ aggregator)
  utils/       serializers
migrations/    alembic async env + versions
tests/         conftest + auth/users/roles suites
```
