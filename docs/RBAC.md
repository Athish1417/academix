# Academix RBAC — Roles & Permissions

## Model

- **Permission** = `resource:action` (optionally `:scope`). Stored in `permissions` table.
- **Role** = named bundle of permissions (`roles` + `role_permissions`).
- **User** has many roles (`user_roles`); effective permissions = union of role permissions.
- **Super Admin** (`is_super_admin=true`) bypasses permission checks (implicit `*`).
- **Scopes:** `own` (self/child data), `dept`, `institution`, `global`. Phase 1 enforces
  `institution` scoping via tenant column; finer scopes land with owning modules.

## Enforcement

- **Backend:** FastAPI dependency `require_permission("user:read")` on each route + tenant scoping.
- **Frontend:** `usePermissions()` gates routes (guards) and UI affordances (buttons/menu items).
  UI gating is UX only; the backend is the security boundary.

## Phase 1 permission catalog

Seeded now (module permissions added in their phases):

| Resource | Actions |
|---|---|
| `dashboard` | `read` |
| `user` | `read`, `create`, `update`, `delete` |
| `role` | `read`, `create`, `update`, `delete` |
| `setting` | `read`, `update` |
| `audit` | `read` |

Full catalog (~40 resources × CRUD) grows each phase; the seeder is idempotent and additive.

## Phase 2 permission catalog (Academics)

Added by the Phase 2 seeder (each resource gets `read`, `create`, `update`, `delete`):

| Resource | Actions |
|---|---|
| `student` | `read`, `create`, `update`, `delete` |
| `teacher` | `read`, `create`, `update`, `delete` |
| `parent` | `read`, `create`, `update`, `delete` |
| `admission` | `read`, `create`, `update`, `delete` |
| `department` | `read`, `create`, `update`, `delete` |
| `program` | `read`, `create`, `update`, `delete` |
| `course` | `read`, `create`, `update`, `delete` |
| `subject` | `read`, `create`, `update`, `delete` |

Admission pipeline transitions (`/review`, `/approve`, `/reject`, `/cancel`, `/enroll`) are all
gated by `admission:update`.

### Phase 2 role grants (additive to Phase 1)

| Role | Added grants |
|---|---|
| `principal`, `vice_principal` | read on all 8 academics resources |
| `admin` | full CRUD on all 8 academics resources |
| `teacher` | `student:read`, `course:read`, `subject:read`, `department:read`, `program:read` |
| `receptionist` | `admission:read/create/update`, `student:read`, `parent:read/create` |

## Phase 3 permission catalog (Academic Operations)

Added by the Phase 3 seeder (each resource gets `read`, `create`, `update`, `delete`):

| Resource | Covers |
|---|---|
| `attendance` | daily / subject-wise attendance + bulk marking + summary |
| `timetable` | weekly timetable slots (conflict-checked) |
| `room` | rooms |
| `section` | class sections |
| `exam` | exams, exam types, exam schedules, grade scales |
| `mark` | marks entry + report cards |
| `calendar` | academic years, terms, calendar events |

### Phase 3 role grants (additive)

| Role | Added grants |
|---|---|
| `principal`, `vice_principal` | read on all 7 operations resources |
| `admin` | full CRUD on all 7 operations resources |
| `teacher` | `attendance:read/create/update`, `mark:read/create/update`, `timetable:read`, `exam:read`, `section:read`, `room:read`, `calendar:read` |
| `receptionist` | `calendar:read`, `timetable:read` |

## Phase 4 permission catalog (Administration & Finance)

Fine-grained — each of the **22 resources** below gets `read`, `create`, `update`, `delete`
(88 permissions → **160 total**):

| Module | Resources |
|---|---|
| Fees | `feecategory`, `feestructure`, `concession`, `feeassignment` (assignments + installments), `payment` (payments + receipts) |
| Library | `bookcategory`, `author`, `publisher`, `book` (books + copies), `bookissue` (issue/return + reservations) |
| Hostel | `hostelbuilding` (buildings + floors), `hostelroom` (rooms + beds), `hostelallocation` |
| Transport | `vehicle`, `driver`, `route` (routes + stops), `transportassignment` |
| Inventory | `assetcategory`, `vendor`, `asset` (assets + purchases), `assetallocation`, `assetmaintenance` |

### Phase 4 role grants (additive)

| Role | Added grants |
|---|---|
| `principal`, `vice_principal` | read on all 22 resources |
| `admin` | full CRUD on all 22 resources |
| `accountant` | full on `feecategory`, `feestructure`, `concession`, `feeassignment`, `payment` |
| `librarian` | full on `bookcategory`, `author`, `publisher`, `book`, `bookissue` |
| `hostel_warden` | full on the 3 hostel resources + `feeassignment:read`, `payment:read` |
| `transport_manager` | full on the 4 transport resources + `feeassignment:read`, `payment:read` |

## Roles (14) — seeded as system roles

| name | label | Phase 1 permissions |
|---|---|---|
| `super_admin` | Super Admin | * (implicit bypass) |
| `principal` | Principal | dashboard:read, user:read, role:read, setting:read, audit:read |
| `vice_principal` | Vice Principal | dashboard:read, user:read, role:read |
| `admin` | Admin | dashboard:read, user:* , role:read, setting:read/update |
| `teacher` | Teacher | dashboard:read |
| `student` | Student | dashboard:read |
| `parent` | Parent | dashboard:read |
| `accountant` | Accountant | dashboard:read |
| `receptionist` | Receptionist | dashboard:read, user:read |
| `hr` | HR | dashboard:read, user:read |
| `librarian` | Librarian | dashboard:read |
| `transport_manager` | Transport Manager | dashboard:read |
| `hostel_warden` | Hostel Warden | dashboard:read |
| `guest` | Guest | (none) |

Roles gain permissions as their modules ship. Assignments are editable in the Roles UI
(system role `name` is immutable; label/description/permissions are editable).

## Default seeded super admin

`super_admin@academix.dev` / `Academix@123` (dev only — change on first deploy).
Belongs to the seeded demo institution `Academix Demo School`.
