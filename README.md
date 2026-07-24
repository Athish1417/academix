<div align="center">

# 🎓 Academix

### A modern, AI-ready College &amp; School ERP — built with FastAPI, React &amp; TypeScript

*Manage academics, people, operations, and finance in one premium, multi-tenant platform.*

[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

[![Tests](https://img.shields.io/badge/tests-passing-brightgreen?style=flat-square)](#-testing)
[![CI](https://img.shields.io/badge/CI-ready-blue?style=flat-square&logo=githubactions&logoColor=white)](#)
[![License](https://img.shields.io/badge/license-MIT-black?style=flat-square)](#-license)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-ff69b4?style=flat-square)](#)

</div>

---

**Academix** is a full-stack, multi-tenant **College ERP** that unifies the entire institution
lifecycle — authentication and access control, student/teacher/parent management, admissions,
the academic structure, day-to-day operations (attendance, timetable, exams), and the
administrative &amp; financial backbone (fees, library, hostel, transport, inventory). It is built on
a strictly layered **FastAPI + SQLAlchemy (async)** backend and a **React 19 + TypeScript** SPA,
with an **AI-ready** provider abstraction reserved for upcoming phases.

## 📑 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Architecture](#-project-architecture)
- [Screenshots](#-screenshots)
- [Installation](#-installation)
- [API](#-api)
- [Testing](#-testing)
- [Roadmap](#-roadmap)
- [Future Enhancements](#-future-enhancements)
- [Author](#-author)
- [License](#-license)

## ✨ Features

Academix is delivered in reviewed phases; each ships the full vertical slice (models → migrations →
services → API → UI → RBAC → tests → docs).

<details open>
<summary><b>Phase 1 — Foundation</b></summary>

- 🔐 **Authentication** — JWT access + rotating refresh tokens
- 🛡️ **Role-Based Access Control (RBAC)** — DB-driven `resource:action` permissions, 14 system roles
- 👤 **User Management** — full CRUD, role assignment, password reset
- 📊 **Dashboard** — animated stat cards, charts, activity feed
- 📝 **Audit Logging** — request/audit middleware over every mutation

</details>

<details>
<summary><b>Phase 2 — Academics</b></summary>

- 🎓 **Student Management** &nbsp;·&nbsp; 🧑‍🏫 **Teacher Management** &nbsp;·&nbsp; 👪 **Parent / Guardian Management**
- 📥 **Admissions** — a full application pipeline (submitted → review → approved → enrolled) that creates a student on enrollment
- 🏛️ **Departments** &nbsp;·&nbsp; 🎯 **Programs** &nbsp;·&nbsp; 📚 **Subjects** &nbsp;·&nbsp; 📗 **Courses** (subject offerings with assigned teachers)

</details>

<details>
<summary><b>Phase 3 — Academic Operations</b></summary>

- 🗓️ **Academic Years &amp; Terms** &nbsp;·&nbsp; 🧩 **Sections** &nbsp;·&nbsp; 🚪 **Rooms**
- ✅ **Attendance Management** — daily, subject-wise &amp; teacher-wise, with bulk marking and summaries
- ⏰ **Timetable Management** — weekly slots with **teacher / room / section conflict validation**
- 📅 **Academic Calendar** — holidays, events &amp; activities
- 🧪 **Examination Management** — exam types, exams, per-subject schedules
- 🧮 **Marks Management** — bulk entry, automatic **grade calculation** &amp; report cards
- 🏅 **Grade Scales** — configurable percentage → grade/point bands

</details>

<details>
<summary><b>Phase 4 — Administration &amp; Finance</b></summary>

- 💰 **Fee Management** — categories, structures (line items), student assignments, installments &amp; due dates, **partial payments** with automatic **balance** &amp; **late-fine** calculation, **printable receipts**, and **concessions / scholarships**
- 📖 **Library Management** — books, copies, authors, publishers, categories; **issue / return / reservation** with availability checks and **overdue fines**; a library dashboard
- 🏨 **Hostel Management** — buildings, floors, rooms &amp; beds; **bed allocation** with **overbooking prevention** and one-active-allocation-per-student; room availability
- 🚌 **Transport Management** — vehicles, drivers, routes &amp; stops; student assignments with duplicate-route prevention
- 📦 **Inventory &amp; Assets** — asset categories, assets, vendors, purchases, allocation &amp; maintenance with a status state machine; inventory dashboard
- 🔗 **Unified billing** — hostel &amp; transport charges flow into the fee ledger as student fee assignments

</details>

## 🧰 Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | FastAPI · SQLAlchemy 2.0 (async) · Alembic · Pydantic v2 · Python 3.10+ |
| **Frontend** | React 19 · TypeScript · Vite · Tailwind CSS · TanStack Query · React Hook Form · Zod · Axios · Recharts |
| **Database** | SQLite (development) · **PostgreSQL-ready** (production) |
| **Testing** | Pytest · Vitest · React Testing Library |
| **Auth &amp; Security** | JWT (access + rotating refresh) · bcrypt · DB-driven RBAC |
| **Tooling** | npm workspaces (monorepo) · ESLint · GitHub-Actions-ready |
| **Version Control** | Git · GitHub |

## 🏗️ Project Architecture

The backend is **strictly layered** — each request flows top-down and only the repository layer
touches the database:

```
Router  →  Service  →  Repository  →  Model
  │           │            │            └─ SQLAlchemy ORM (mixins: UUID, timestamps,
  │           │            │               soft-delete, audit, tenant)
  │           │            └─ the only layer that runs queries (tenant + soft-delete aware)
  │           └─ business rules, validation, cross-entity guards
  └─ thin HTTP layer: permission gate + request/response schemas (Pydantic)
```

The frontend mirrors this with self-contained **feature modules** (service → hooks → pages/forms),
a shared CRUD factory, a design-system component kit, and route/permission gating.

<details>
<summary><b>Folder tree</b></summary>

```
academix/
├── apps/
│   ├── api/                      # FastAPI backend
│   │   ├── app/
│   │   │   ├── api/v1/           # Routers (one per resource)
│   │   │   ├── services/         # Business logic
│   │   │   ├── repositories/     # Data access (BaseRepository + per entity)
│   │   │   ├── models/           # SQLAlchemy models + mixins
│   │   │   ├── schemas/          # Pydantic request/response + shared enums
│   │   │   ├── core/             # config, security, exceptions, pagination
│   │   │   ├── auth/             # JWT + require_permission dependency
│   │   │   ├── database/         # base, session, seeder
│   │   │   └── middleware/       # request-id, audit, error handling
│   │   ├── migrations/           # Alembic versions
│   │   └── tests/                # Pytest integration suites
│   └── web/                      # React + Vite SPA
│       └── src/
│           ├── modules/          # Feature modules (users, students, fees, library, …)
│           ├── components/       # DataTable, PageHeader, StatCard, UI kit
│           ├── routes/           # Guarded, lazy router + paths
│           ├── services/         # Axios instance + API helpers
│           ├── hooks/ store/     # usePermissions, useAuth, Zustand UI store
│           ├── constants/        # nav, roles/permissions
│           └── types/            # API types
├── docs/                         # ROADMAP, API_CONTRACT, RBAC, PHASE2–4
├── packages/  ·  infra/          # shared config · Docker/CI (as phases progress)
└── package.json                  # npm workspaces
```

</details>

## 📸 Screenshots

> Replace the placeholders below with real screenshots (e.g. under `docs/screenshots/`).

| | |
|---|---|
| **Login** <br> ![Login](docs/screenshots/login.png) | **Dashboard** <br> ![Dashboard](docs/screenshots/dashboard.png) |
| **Student Management** <br> ![Students](docs/screenshots/students.png) | **Attendance** <br> ![Attendance](docs/screenshots/attendance.png) |
| **Timetable** <br> ![Timetable](docs/screenshots/timetable.png) | **Exams** <br> ![Exams](docs/screenshots/exams.png) |

## 🚀 Installation

Academix is an **npm-workspaces monorepo**. Run the backend and frontend in two terminals.

### Prerequisites
- Python 3.10+ &nbsp;·&nbsp; Node.js 18+ &nbsp;·&nbsp; npm

### Backend (`apps/api`)

```bash
cd apps/api

# 1. Create & activate a virtual environment
python -m venv .venv
# Windows:  .\.venv\Scripts\activate    |    macOS/Linux:  source .venv/bin/activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment (see .env.example)
cp .env.example .env

# 4. Run database migrations
alembic upgrade head

# 5. Seed roles, permissions & a demo admin
python -m app.database.seed

# 6. Start the API (http://localhost:8000)
uvicorn app.main:app --reload
```

**Example `.env`:**

```env
DATABASE_URL=sqlite+aiosqlite:///./academix.db   # or postgresql+asyncpg://user:pass@localhost/academix
JWT_SECRET=change-me-in-production
ENVIRONMENT=development
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7
```

**Seeded chairman / super admin (development):** `chairman@academix.dev` / `Academix@123`

### Frontend (`apps/web`)

```bash
cd apps/web
npm install
npm run dev        # http://localhost:5173  (proxies /api to :8000)
```

**Example `apps/web/.env`:**

```env
VITE_API_URL=/api/v1
```

## 🔌 API

Interactive **Swagger / OpenAPI** docs are served by FastAPI:

```
http://localhost:8000/docs
```

The full REST contract (envelopes, endpoints, permission gates) lives in
[`docs/API_CONTRACT.md`](docs/API_CONTRACT.md).

## 🧪 Testing

**Backend** (Pytest):

```bash
cd apps/api
pytest            # or:  python -m pytest -q
```

**Frontend** (Vitest + React Testing Library):

```bash
cd apps/web
npm test          # or:  npm run test
```

Quality gates also include `npm run typecheck`, `npm run lint`, and `npm run build`.

## 🗺️ Roadmap

| Phase | Scope | Status |
|---|---|---|
| **Phase 1** | Foundation — Auth, RBAC, Users, Dashboard, Audit | ✅ **Complete** |
| **Phase 2** | Academics — Students, Teachers, Parents, Admissions, Departments, Programs, Subjects, Courses | ✅ **Complete** |
| **Phase 3** | Academic Operations — Attendance, Timetable, Exams, Marks &amp; Grades, Academic Calendar | ✅ **Complete** |
| **Phase 4** | Administration &amp; Finance — Fees, Library, Hostel, Transport, Inventory | ✅ **Complete** |
| **Phase 5** | AI Modules — assistant, analytics, insights, automation | ⏳ Planned |
| **Deployment** | Docker, CI/CD, production hardening | ⏳ Planned |

See [`docs/ROADMAP.md`](docs/ROADMAP.md) for the detailed plan.

## 🔮 Future Enhancements

- 🤖 **AI Academic Assistant** — natural-language help across the ERP
- 📈 **AI Analytics** — predictive insights on performance, attendance &amp; fees
- 💳 Payment-gateway integrations for online fee collection
- 🔔 **Notifications** — email / SMS / push
- 🌐 Parent / Student / Teacher **portals**
- 📱 **Mobile App**
- 🐳 **Docker** &amp; **CI/CD** pipelines
- ☁️ Cloud **deployment** &amp; production observability

## 👤 Author

**Developed by Athish**

- GitHub: [@your-github](https://github.com/)
- LinkedIn: [your-linkedin](https://www.linkedin.com/)
- Email: your.email@example.com

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

<div align="center">

⭐ If you find Academix useful, consider giving it a star!

</div>
