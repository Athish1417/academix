# Academix — Development Roadmap

AI-powered School ERP. OpenEduCat 18 feature parity, original premium product. Built one
approved phase at a time; each phase ships FE + BE + models + APIs + validation + UI + tests + docs.

## Locked decisions
- **Repo:** npm-workspaces monorepo at `academix/` (no pnpm available → npm workspaces).
- **Tenancy:** SaaS, shared DB + `institution_id` tenant column, row-level scoping.
- **AI:** provider abstraction with mocked responses now; real Claude provider in Phase 6.

## Architecture (summary)
- **Backend:** FastAPI, SQLAlchemy 2.0 async, Alembic, Pydantic v2, layered
  `router → service → repository → model`. JWT (access + rotating refresh), DB-driven RBAC,
  tenant + audit middleware, structured logging, standardized envelopes. PostgreSQL (~90 tables).
- **Frontend:** React 19 + Vite + TS, TailwindCSS, Academix DS (shadcn-style, original),
  Framer Motion, TanStack Query (server state), Zustand (UI state), React Router (guarded,
  lazy), RHF + Zod. Three surfaces: admin console + parent/student/teacher portals.
- **Design system:** 8px grid; radii 12/16/20; Inter; indigo/blue/slate + green/purple/orange;
  light + dark; three-layer tokens; shared motion variants.

## Estimates
Pages ~95–110 · APIs ~380–430 · Tables ~90 · Roles 14 · Modules ~40.

## Phases
1. **Foundation** — setup, theme, auth, RBAC, layout, sidebar, dashboard shell, DB core, user management. **✓ done**
2. **Academics** — Students, Teachers, Parents, Admissions, Departments, Courses, Programs, Subjects, academic structure. **✓ done** (see [`PHASE2.md`](PHASE2.md))
3. **Academic Operations** — Attendance, Timetable, Examinations, Marks & Grades, Academic Calendar (sections, rooms). **✓ done** (see [`PHASE3.md`](PHASE3.md))
4. **Administration & Finance** — Fee Management, Library, Hostel, Transport, Inventory & Assets (unified billing). **✓ done** (see [`PHASE4.md`](PHASE4.md)) **← current**
5. Reports, Analytics, Notifications, Website, Parent/Student/Teacher portals.
6. AI — OCR, prediction models, chatbot, insights, automation.
7. Optimization, accessibility (WCAG AA), testing, deployment, documentation.

## Contracts
- API contract: [`API_CONTRACT.md`](API_CONTRACT.md)
- RBAC roles/permissions: [`RBAC.md`](RBAC.md)

## Phase Definition of Done
Working end-to-end (FE↔BE), migrations + idempotent seed, validation on all inputs,
RBAC enforced both sides, tests passing, module README/docs updated, no placeholders/TODOs.
