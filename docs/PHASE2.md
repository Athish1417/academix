# Phase 2 — Academics (data model & module map)

Phase 2 adds the academic core following the Phase 1 layered architecture
(`router → service → repository → model`) and RBAC. All entities are UUID-PK,
timestamped, soft-deletable, audited, and tenant-scoped (`institution_id`).
Per-institution codes are unique via composite `UniqueConstraint`.

## Entities & relationships

```
Department 1─* Subject
Department 1─* Program
Department 1─* Teacher
Department 0..1 head_teacher ──▶ Teacher   (soft reference, no FK)

Program 1─* Course
Program 1─* Student

Course ─▶ Program (FK, required)
Course ─▶ Subject (FK, required)
Course *─* Teacher            (course_teachers)

Student *─1 Program
Student *─* Parent            (student_parents, carries `relationship`)
Student 0..1 ──▶ User         (optional login link)
Teacher 0..1 ──▶ User
Parent  0..1 ──▶ User

Admission *─1 Program
Admission 0..1 ──▶ Student    (set on enrollment)
```

### Key decisions
- **Identity link** — Student/Teacher/Parent each carry a nullable `user_id` FK. A profile is
  not a login; accounts are provisioned separately.
- **Course vs Subject** — a Subject is a reusable catalog entry under a Department; a Course is a
  Subject *offered within a Program* with a code/credits and assigned teacher(s).
- **Admissions** — an application entity with a pipeline
  `submitted → under_review → approved/rejected → enrolled|cancelled`. Enrolling an approved
  application **creates a Student** (and optionally a linked guardian).
- **Enums** are stored as `String` columns and validated by Pydantic; choices are exposed at
  `GET /academics/meta/enums`.
- `Department.head_teacher_id` is a soft reference (plain `Uuid`, no FK) to avoid a circular
  Department↔Teacher DDL dependency; it is validated in the service.

## Backend layout (per entity)
`app/models/<e>.py` · `app/schemas/<e>.py` (+ shared `schemas/academics.py` enums/briefs) ·
`app/repositories/<e>_repo.py` · `app/services/<e>_service.py` · `app/api/v1/<e>.py` ·
serializers in `app/utils/serializers.py`. Permissions seeded in `app/database/seed.py`.
Migration: `migrations/versions/*_phase_2_academics.py`.

## Frontend layout (per entity)
`src/modules/<feature>/{<feature>.service.ts, hooks.ts, <Feature>ListPage.tsx, <Feature>FormDialog.tsx}`
(+ detail drawers for Students/Teachers, an enroll dialog for Admissions). Shared helpers live in
`src/modules/academics/` (`crud.ts` factory, `form-kit.tsx`, `lookups.ts`). Routes in
`src/routes/{paths,router}.tsx`; nav in `src/constants/nav.ts`; permission codes in
`src/constants/roles.ts`; types in `src/types/api.ts`.

## Testing
- Backend: pytest integration suites per entity (`apps/api/tests/test_*.py`) — CRUD, duplicate
  (409), validation (422), permission-denied (403), dependency/transition guards, and the full
  admissions pipeline (enroll-creates-Student).
- Frontend: Vitest + React Testing Library (`apps/web`, `npm run test`).
