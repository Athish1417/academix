# Academix

**Next-Generation AI-Powered School ERP** — a premium, enterprise-grade SaaS platform for schools, colleges, and universities.

> Functional parity with OpenEduCat 18, reimagined as an original, modern, interactive product. Not an Odoo clone.

## Monorepo layout

```
academix/
├── apps/
│   ├── web/     # React 19 + Vite + TypeScript SPA (Academix DS)
│   └── api/     # FastAPI + SQLAlchemy (async) backend
├── packages/    # Shared config / types (added as phases progress)
├── infra/       # Docker, compose, CI
└── docs/        # Architecture, API contract, RBAC matrix, ADRs
```

## Tech stack

- **Frontend:** React 19, Vite, TypeScript, TailwindCSS, shadcn-style DS, Framer Motion, TanStack Query, React Router, React Hook Form, Zod, Axios, Recharts, Lucide.
- **Backend:** FastAPI, Python 3.10+, SQLAlchemy 2.0 (async), Alembic, Pydantic v2, JWT auth, PostgreSQL.
- **AI:** Provider-abstracted (Claude via Anthropic API), mocked in early phases.

## Getting started

Backend: [`apps/api/README.md`](apps/api/README.md)
Frontend: [`apps/web/README.md`](apps/web/README.md)

## Roadmap & phases

See [`docs/ROADMAP.md`](docs/ROADMAP.md). Development proceeds one approved phase at a time.

**Current status: Phase 1 — Foundation** (auth, RBAC, layout, dashboard, user management, DB core).
