# @academix/web

The Academix admin console — Phase 1 (Foundation). A premium, AI-native School
ERP front end built with React 19, Vite, TypeScript, TailwindCSS, and the
**Academix Design System** (an original shadcn-style kit built on Radix).

## Stack

- **React 19 + Vite + TypeScript (strict)**
- **TailwindCSS v3** with a three-layer CSS-variable token system (light + dark)
- **Academix DS** — original primitives (`src/components/ui`) built on Radix
- **Framer Motion** — page transitions, hover-lift, staggered reveals, springs
- **TanStack Query** — server state · **Zustand** — UI state (theme, sidebar, ⌘K)
- **React Router v6** — lazy, guarded routes · **RHF + Zod** — forms/validation
- **Axios** — client with token attach + silent refresh · **Recharts** — charts
- **cmdk** command palette · **sonner** toasts · **lucide-react** icons

## Getting started

From the repo root (npm workspaces, **not** pnpm):

```bash
npm install                 # installs all workspaces
npm run dev --workspace apps/web    # or: npm run dev:web
```

The app runs at http://localhost:5173 and proxies `/api` → `http://localhost:8000`.
Ensure the backend is running under `/api/v1`.

### Scripts (run inside `apps/web`)

| Script            | Description                                  |
| ----------------- | -------------------------------------------- |
| `npm run dev`     | Start the Vite dev server                    |
| `npm run build`   | Type-check (`tsc --noEmit`) then `vite build`|
| `npm run preview` | Preview the production build                 |
| `npm run lint`    | ESLint (flat config)                         |

### Environment

Copy `.env.example` → `.env`:

```
VITE_API_URL=/api/v1
```

## Dev seed login

```
super_admin@academix.dev  ·  Academix@123
```

## Auth flow

- `POST /auth/login` → access token (memory + localStorage) + refresh token
  (localStorage). User hydrated from the login payload and `/auth/me`.
- Axios request interceptor attaches `Authorization: Bearer <access>`.
- On `401`, a single silent `POST /auth/refresh` runs, tokens rotate, and the
  original request retries. If refresh fails, tokens clear and the app
  redirects to `/login`.
- `usePermissions().has(code)` + `ProtectedRoute` gate routes and UI; super
  admins bypass all checks. The sidebar renders only permitted items.

## Structure

```
src/
├── app/          # main, App, providers (QueryClient, Theme, Router, Toaster)
├── components/   # Academix DS (ui/) + StatCard, DataTable, CommandPalette, …
├── layouts/      # AuthLayout, DashboardLayout, Sidebar, Navbar
├── modules/      # auth, dashboard, users (users + roles), settings
├── pages/        # NotFound, Forbidden
├── hooks/        # useAuth, usePermissions, useDebounce, useMediaQuery, …
├── services/     # axios instance + interceptors, token store, query client
├── routes/       # router (lazy), ProtectedRoute, path constants
├── context/      # AuthProvider, ThemeProvider
├── store/        # Zustand UI store
├── animations/   # shared Framer Motion variants
├── types/        # API + auth types (mirror docs/API_CONTRACT.md)
├── constants/    # nav, roles/permissions
└── theme/        # tokens.css (CSS vars), index.css (Tailwind layers)
```

## Screens

- **Login** — split branded layout, animated aurora, RHF + Zod, seed hint.
- **App shell** — collapsible spring sidebar, ⌘K command palette, theme toggle,
  responsive mobile drawer.
- **Dashboard** — animated stat cards (real user count + labelled demo metrics),
  Recharts enrollment/attendance charts, activity feed, quick actions, AI card.
- **Users** — server-paginated/sorted/searchable DataTable, create/edit dialog
  (role multi-select), reset password, activate/deactivate, delete, detail drawer.
- **Roles** — role cards with permission/user counts, editor with a
  resource-grouped permission picker.
- **Academics (Phase 2)** — Students, Teachers, Parents, Admissions, Departments,
  Programs, Subjects, Courses. Each is a server-paginated/sorted/searchable DataTable
  with a create/edit dialog (RHF + Zod), permission-gated row actions, and filters.
  Students/Teachers have detail drawers; **Admissions** drives the application pipeline
  (review → approve/reject → enroll, plus cancel) with an enroll dialog that creates a
  Student. Shared CRUD/query/form helpers live in `src/modules/academics/`.
- **Academic Operations (Phase 3)** — Sections, Rooms, Academic Years & Calendar, Exam
  Types, Grade Scales (dynamic bands), Exams and Exam Schedules as CRUD tables. Three
  interactive pages: **Timetable** (per-section weekly grid with conflict-aware slot creation),
  **Attendance** (section+date marking sheet with bulk save and a status summary), and
  **Marks & Reports** (marks-entry grid + report-card viewer with computed grades).
- **Administration & Finance (Phase 4)** — Fee Categories/Structures/Concessions, **Student Fees**
  (assignment ledger with record-payment and printable receipts), Payments; Library catalog
  (Books, Copies, Authors, Publishers, Categories), **Circulation** (issue/return/reservations) and
  a **Library Dashboard**; Hostel Buildings/Floors/Rooms/Beds and **Allocations** (bed picker);
  Transport Vehicles/Drivers/Routes/Stops and **Assignments**; Inventory Assets/Categories/Vendors,
  Allocations, Maintenance and an **Inventory Dashboard**. Hostel/transport charges surface in the
  unified fee ledger.
- **403 / 404** — on-brand error pages.

Testing: Vitest + React Testing Library (`npm run test`).

Demo widgets are clearly labelled **Demo**; all user/role data is live from the API.
