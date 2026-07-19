# Phase 4 — Administration & Finance (data model & module map)

Phase 4 adds the administrative and financial backbone — Fee Management, Library, Hostel,
Transport, and Inventory & Assets (~30 entities) — following the Phase 1 layered architecture and
RBAC. All entities are UUID-PK, timestamped, soft-deletable, audited, and tenant-scoped;
per-institution codes are unique via composite `UniqueConstraint`. Enum-like fields are `String`
columns validated by Pydantic and surfaced at `/<domain>/meta/enums`.

## Modules & relationships

```
FEES
  FeeCategory                         (tuition/hostel/transport/exam/other)
  FeeStructure 1─* FeeStructureItem ─▶ FeeCategory   (+ program?, academic_year?, fine_per_day)
  Concession                          (percentage | fixed)
  StudentFeeAssignment ─▶ Student, FeeStructure?, Concession?
     ├─ source_module (academic|hostel|transport) + source_ref_id   ← UNIFIED BILLING
     ├─ 1─* FeeInstallment
     └─ 1─* FeePayment (receipt_number)          balance/fine computed on read

LIBRARY
  BookCategory, Author, Publisher
  Book *─* Author (book_authors) ; Book ─▶ Category?, Publisher?
  BookCopy ─▶ Book        (status: available/issued/reserved/lost/damaged)
  BookIssue ─▶ BookCopy, Student   (issue/return, overdue fine)
  BookReservation ─▶ Book, Student

HOSTEL
  HostelBuilding 1─* HostelFloor 1─* HostelRoom 1─* HostelBed
  HostelAllocation ─▶ Student, HostelBed     (bed occupancy + one active per student)

TRANSPORT
  Vehicle ─▶ Driver? ; Route ─▶ Vehicle? ; Route 1─* RouteStop
  TransportAssignment ─▶ Student, Route, RouteStop?   (one active per student)

INVENTORY
  AssetCategory, Vendor
  Asset ─▶ AssetCategory?, Vendor?   (status machine: available/issued/damaged/maintenance/disposed)
  PurchaseRecord ─▶ Vendor?, Asset?
  AssetAllocation ─▶ Asset  ;  AssetMaintenance ─▶ Asset
```

### Key decisions & business rules
- **Fine-grained RBAC** — 22 resources × CRUD (88 new permissions, 160 total). The pre-seeded
  roles map on: `accountant`→fees, `librarian`→library, `hostel_warden`→hostel,
  `transport_manager`→transport (+ read on fees for the last two).
- **Unified billing** — a `StudentFeeAssignment` carries `source_module` + `source_ref_id`.
  Creating a hostel allocation or transport assignment with a fee automatically generates a linked
  fee assignment, so every charge shows up in one student ledger.
- **Fees** — partial payments supported; `balance = net − Σ payments` and `fine` (overdue days ×
  `fine_per_day`) are **computed on read**; concessions reduce `net_amount`; each payment mints a
  `receipt_number` and a structured receipt (rendered/printed by the frontend, no PDF dependency).
- **Library** — issuing requires an available copy (**409** otherwise); returns compute the
  overdue fine and free the copy; a dashboard aggregates counts.
- **Hostel** — a bed must be free (**409** on overbooking) and a student may hold only one active
  allocation (**409**); vacating frees the bed; `available_beds` is computed per room.
- **Transport** — one active assignment per student (**409** on duplicate).
- **Inventory** — an asset status state machine driven by allocation/return and
  maintenance/complete actions; a dashboard aggregates by status + total value.

## Backend layout
`app/models/*.py` (~30 tables; `book_authors` in `models/associations.py`) → migration
`*_phase_4_administration_finance.py`. Shared enums/briefs in
`app/schemas/{finance,library,facilities,inventory}.py`. Per-entity `schemas/`, `repositories/`,
`services/`, `api/v1/`. Meta enums added to `app/api/v1/academics.py`. Permissions in
`app/database/seed.py`.

## Frontend layout
CRUD list pages over the shared `src/modules/academics/` helpers for every catalog, plus action
pages: **Student Fees** (assignment ledger + record-payment + printable receipt), **Circulation**
(issue/return/reservations), **Library** & **Inventory dashboards** (StatCards), **Hostel
Allocations** (bed picker), **Transport Assignments**. Nav sections Finance / Library / Hostel /
Transport / Inventory; permission codes in `constants/roles.ts`; types in `types/api.ts`; lookups
in `modules/academics/lookups.ts`.

## Testing
- Backend: pytest integration suites per module — CRUD, 409/422/403, and business rules (partial
  payment → balance/receipt, library issue-unavailable → 409 + return fine, hostel overbooking →
  409, transport duplicate → 409, inventory status transitions, unified-billing side effects).
- Frontend: Vitest + React Testing Library.
