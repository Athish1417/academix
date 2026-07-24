# Academix API Contract — Phase 1

Base URL: `/api/v1`. All responses JSON. Auth via `Authorization: Bearer <access_token>`.

## Conventions

### Success envelope
Single resource:
```json
{ "data": { ... } }
```
Collection (paginated):
```json
{
  "data": [ ... ],
  "meta": { "page": 1, "page_size": 20, "total": 137, "total_pages": 7 }
}
```

### Error envelope
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human readable summary",
    "details": [ { "field": "email", "message": "Invalid email" } ],
    "request_id": "req_abc123"
  }
}
```
Error codes: `VALIDATION_ERROR` (422), `UNAUTHORIZED` (401), `FORBIDDEN` (403),
`NOT_FOUND` (404), `CONFLICT` (409), `RATE_LIMITED` (429), `INTERNAL` (500).

### List query params (all list endpoints)
`page` (default 1), `page_size` (default 20, max 100), `sort` (e.g. `-created_at`),
`search` (free text), plus resource-specific filters (e.g. `role`, `is_active`, `status`).

### Common object fields
Every persisted entity returns: `id` (uuid), `created_at`, `updated_at` (ISO-8601 UTC).
Soft-delete, tenant (`institution_id`), and audit user columns exist server-side but are
not exposed unless relevant.

---

## Auth

### POST `/auth/login`
Request: `{ "email": string, "password": string }`
Response 200:
```json
{
  "data": {
    "access_token": "jwt...",
    "refresh_token": "jwt...",
    "token_type": "bearer",
    "expires_in": 900,
    "user": { /* User object — embeds role, roles, permissions, institution */ }
  }
}
```
401 on bad credentials or inactive/suspended user. The `user` object carries the
authenticated **User**, their primary **role** (+ full `roles`), effective
**permissions**, and the **institution** they belong to. Email/password only —
Email OTP is a documented future step (see `docs/AUTHENTICATION.md`), not yet live.

### POST `/auth/refresh`
Request: `{ "refresh_token": string }`
Response 200: same shape as login (rotates refresh token). 401 if invalid/revoked/reused.

### POST `/auth/logout`
Request: `{ "refresh_token": string }` — revokes the refresh token. Response 204.

### GET `/auth/me`  (auth required)
Response 200: `{ "data": { /* User object incl. roles + permissions */ } }`

### GET `/profile`  (auth required)
Self-service. Response 200: `{ "data": User }` for the authenticated user (no id
param — inherently institution-isolated).

### PATCH `/profile`  (auth required)
Self-service edit of **personal info only**: `first_name`, `last_name`,
`full_name`, `phone`, `personal_email`, `gender`, `date_of_birth`, `address`,
`profile_photo`. Cannot change email, role, status, department, or institution
(no self-escalation). Response 200: `{ "data": User }`.

---

## Users  (permission-gated)

### GET `/users` — `user:read`
List with filters: `role`, `is_active`, `search` (name/email).
Returns paginated `User` collection.

### POST `/users` — `user:create`
Request (`full_name` optional — derived from `first_name`+`last_name` when omitted):
```json
{
  "email": "jane@school.edu",
  "full_name": "Jane Doe",
  "first_name": "Jane?",
  "last_name": "Doe?",
  "password": "string (min 8)",
  "phone": "string?",
  "official_email": "string?",
  "personal_email": "string?",
  "employee_id": "string?",
  "student_registration_number": "string?",
  "gender": "male | female | other?",
  "date_of_birth": "YYYY-MM-DD?",
  "address": "string?",
  "profile_photo": "string?",
  "status": "active | inactive | suspended (default active)",
  "role_ids": ["uuid", ...],
  "department_id": "uuid?",
  "is_active": true
}
```
Response 201: `{ "data": User }`. 409 if email exists in tenant. 422 if
`department_id` is not a department in the caller's institution. `official_email`
defaults to `email`; the first `role_id` becomes the user's primary `role`.

### GET `/users/{id}` — `user:read`
Response 200: `{ "data": User }`. 404 if not found.

### PATCH `/users/{id}` — `user:update`
Request (all optional): `full_name`, `first_name`, `last_name`, `phone`,
`official_email`, `personal_email`, `employee_id`, `student_registration_number`,
`profile_photo`, `status`, `is_active`, `role_ids`. `status` and `is_active` are
kept coherent (setting one adjusts the other). Response 200: `{ "data": User }`.

### POST `/users/{id}/reset-password` — `user:update`
Request: `{ "new_password": "string (min 8)" }`. Response 204.

### DELETE `/users/{id}` — `user:delete`
Soft delete (sets `deleted_at`). Response 204. Cannot delete self or last super admin (409).

### POST `/users/{id}/restore` — `user:delete`
Reverses a soft delete (clears `deleted_at`, reactivates). Response 200 `{ "data": User }`.
409 if the user is not deleted.

### POST `/users/{id}/activate` — `user:update`
Sets `status=active`, `is_active=true`. Response 200 `{ "data": User }`.

### POST `/users/{id}/deactivate` — `user:update`
Sets `status=inactive`, `is_active=false` (a deactivated user cannot log in).
Response 200 `{ "data": User }`. 409 if deactivating your own account.

### User object
```json
{
  "id": "uuid",
  "email": "jane@school.edu",
  "full_name": "Jane Doe",
  "first_name": "Jane",
  "last_name": "Doe",
  "official_email": "jane@school.edu",
  "personal_email": null,
  "phone": "+1...",
  "employee_id": "EMP-1001",
  "student_registration_number": null,
  "gender": "female",
  "date_of_birth": "1990-05-04",
  "address": "12 Oak Street",
  "avatar_url": null,
  "profile_photo": null,
  "status": "active",
  "email_verified": true,
  "is_active": true,
  "is_super_admin": false,
  "role": { "id": "uuid", "name": "teacher", "label": "Teacher" },
  "roles": [ { "id": "uuid", "name": "teacher", "label": "Teacher" } ],
  "permissions": ["student:read", "attendance:mark", ...],
  "department_id": null,
  "department": { "id": "uuid", "name": "Science", "code": "SCI" },
  "institution": { "id": "uuid", "name": "Academix Demo School", "code": "DEMO", "logo": null },
  "last_login_at": "2026-07-15T10:00:00Z",
  "created_at": "...",
  "updated_at": "..."
}
```
`role` is the primary (single) role; `roles` is the full RBAC set. `avatar_url`
mirrors `profile_photo` for backward compatibility. `last_login_at` is the
"last login" timestamp. Every user always has a non-null `institution`.

---

## Roles & Permissions  (permission-gated)

### GET `/roles` — `role:read`
Paginated `Role` collection with permission counts.

### POST `/roles` — `role:create`
Request: `{ "name": "librarian", "label": "Librarian", "description": "?", "permission_ids": ["uuid"] }`
Response 201: `{ "data": Role }`. 409 on duplicate name.

### GET `/roles/{id}` — `role:read`
Response 200: `{ "data": Role (with full permissions list) }`.

### PATCH `/roles/{id}` — `role:update`
Request (optional): `label`, `description`, `permission_ids`. System roles: label/permissions
editable, `name` immutable. Response 200.

### DELETE `/roles/{id}` — `role:delete`
Response 204. 409 if role is a system role or assigned to users.

### GET `/permissions` — `role:read`
Response 200: `{ "data": [ { "id", "code": "student:read", "resource": "student", "action": "read", "label" } ] }`
(Flat list, groupable by `resource` on the client.)

### Role object
```json
{
  "id": "uuid",
  "name": "teacher",
  "label": "Teacher",
  "description": "Teaching staff",
  "is_system": true,
  "user_count": 12,
  "permissions": ["student:read", "attendance:mark", ...],
  "created_at": "...",
  "updated_at": "..."
}
```

---

## Health / Meta

### GET `/health` — public. `{ "status": "ok", "version": "0.1.0", "db": "ok" }`
### GET `/api/v1/meta/enums` — auth. Returns role list, permission catalog for client bootstrapping.

---

# Academix API Contract — Phase 2 (Academics)

All endpoints below share the Phase 1 conventions (envelopes, list params, error codes,
tenant scoping, Bearer auth). Every list endpoint supports `page`, `page_size`, `sort`,
`search` plus the filters noted. All resources are soft-deletable (DELETE → 204).

## Departments — `department:{read,create,update,delete}`
- `GET /departments` — filters: `is_active`. Search: name, code.
- `POST /departments` — `{ name, code, description?, head_teacher_id? }` → 201. 409 on duplicate code; 422 if `head_teacher_id` unknown.
- `GET /departments/{id}` · `PATCH /departments/{id}` · `DELETE /departments/{id}` — delete 409 if it still has subjects, programs, or teachers.
- Object: `{ id, name, code, description, head_teacher_id, head_teacher: TeacherBrief|null, is_active, created_at, updated_at }`.

## Programs — `program:{read,create,update,delete}`
- `GET /programs` — filters: `level`, `department_id`, `is_active`. Search: name, code.
- `POST /programs` — `{ name, code, description?, level, duration_years?, department_id? }` → 201. 409 duplicate code.
- `GET|PATCH|DELETE /programs/{id}` — delete 409 if it still has courses.
- `level` ∈ `primary|secondary|senior_secondary|undergraduate|postgraduate`.

## Subjects — `subject:{read,create,update,delete}`
- `GET /subjects` — filters: `department_id`, `is_active`. Search: name, code.
- `POST /subjects` — `{ name, code, description?, credit_hours?, department_id? }` → 201. 409 duplicate code.
- `GET|PATCH|DELETE /subjects/{id}` — delete 409 if used by courses.

## Courses — `course:{read,create,update,delete}`
- `GET /courses` — filters: `program_id`, `subject_id`, `is_active`. Search: name, code.
- `POST /courses` — `{ name, code, description?, credits?, program_id, subject_id, teacher_ids[] }` → 201. 422 if program/subject/teacher unknown; 409 duplicate code.
- `GET|PATCH|DELETE /courses/{id}` — PATCH accepts `teacher_ids` to replace the assigned teachers.
- Object embeds `program: ProgramBrief`, `subject: SubjectBrief`, `teachers: TeacherBrief[]`.

## Teachers — `teacher:{read,create,update,delete}`
- `GET /teachers` — filters: `department_id`, `status`, `is_active`. Search: first/last name, employee_code, email.
- `POST /teachers` — `{ employee_code, first_name, last_name, email?, phone?, gender?, date_of_birth?, date_of_joining?, qualification?, designation?, status, address?, department_id?, user_id? }` → 201. 409 duplicate employee_code.
- `GET|PATCH|DELETE /teachers/{id}`. `status` ∈ `active|on_leave|inactive`. Optional `user_id` links a login account.

## Parents — `parent:{read,create,update,delete}`
- `GET /parents` — filters: `is_active`. Search: first/last name, email, phone.
- `POST /parents` — `{ first_name, last_name, email?, phone?, occupation?, address?, user_id?, student_ids[] }` → 201. 422 if a student_id is unknown.
- `GET|PATCH|DELETE /parents/{id}` — PATCH `student_ids` replaces linked students. Object embeds `students: StudentBrief[]`.

## Students — `student:{read,create,update,delete}`
- `GET /students` — filters: `program_id`, `enrollment_status`, `is_active`. Search: first/last name, admission_number, email.
- `POST /students` — `{ admission_number, roll_number?, first_name, last_name, email?, phone?, gender?, date_of_birth?, blood_group?, address?, admission_date?, enrollment_status, program_id?, user_id?, parent_ids[] }` → 201. 409 duplicate admission_number.
- `GET|PATCH|DELETE /students/{id}`. `enrollment_status` ∈ `enrolled|graduated|withdrawn|suspended`. Object embeds `program: ProgramBrief`, `parents: ParentBrief[]`.

## Admissions — `admission:{read,create,update,delete}` (+ transitions gated by `admission:update`)
- `GET /admissions` — filters: `status`, `program_id`. Search: first/last name, application_number, email.
- `POST /admissions` — `{ application_number, first_name, last_name, email?, phone?, gender?, date_of_birth?, parent_name?, parent_phone?, applied_date?, program_id? }` → 201 (status `submitted`). 409 duplicate application_number.
- `GET|PATCH|DELETE /admissions/{id}` — PATCH blocked (409) once `enrolled|cancelled|rejected`.
- Pipeline transitions (body `{ notes? }` unless noted), each returns the updated admission:
  - `POST /admissions/{id}/review` — `submitted` → `under_review`.
  - `POST /admissions/{id}/approve` — `submitted|under_review` → `approved`.
  - `POST /admissions/{id}/reject` — `submitted|under_review` → `rejected`.
  - `POST /admissions/{id}/cancel` — `submitted|under_review|approved` → `cancelled`.
  - `POST /admissions/{id}/enroll` — `approved` → `enrolled`; body `{ admission_number, roll_number?, program_id?, admission_date?, create_parent }`. **Creates a Student** (and, if `create_parent`, a linked guardian) and sets `student_id`.
  - Illegal transitions return 409. Object embeds `program: ProgramBrief`, `student: StudentBrief|null`.

## Academics meta
- `GET /academics/meta/enums` — auth. Returns `{ genders, program_levels, teacher_statuses, enrollment_statuses, parent_relationships, admission_statuses }` for client dropdowns.

---

# Academix API Contract — Phase 3 (Academic Operations)

Shares the Phase 1 conventions. All list endpoints support `page`, `page_size`, `sort`, `search`
plus the filters noted; all resources are soft-deletable.

## Academic Calendar — `calendar:{read,create,update,delete}`
- `GET/POST /academic-years`, `GET/PATCH/DELETE /academic-years/{id}` — `{ name, code?, description?, start_date, end_date, is_current }`. Setting `is_current` unsets it on all other years. 409 on duplicate name or `end_date < start_date`. List filters: `is_active`, `deleted` (soft-deleted only). Lifecycle: `POST /academic-years/{id}/restore` (`calendar:delete`), `POST .../activate`, `POST .../deactivate`, `POST .../set-current` (`calendar:update`). Deactivating clears `is_current`; `set-current` also reactivates.
- `GET/POST /terms`, `.../{id}` — `{ name, academic_year_id, start_date?, end_date?, term_order }`.
- `GET/POST /calendar-events`, `.../{id}` — `{ title, description?, event_type, start_date, end_date?, is_holiday, academic_year_id? }`. Filters: `event_type`, `is_holiday`, `academic_year_id`. `event_type` ∈ holiday|exam|event|activity|meeting.

## Rooms — `room:{read,create,update,delete}`
- `GET/POST /rooms`, `.../{id}` — `{ name, code, building?, capacity?, room_type }`. Filter: `room_type` ∈ classroom|lab|hall|office. 409 duplicate code.

## Sections — `section:{read,create,update,delete}`
- `GET/POST /sections`, `.../{id}` — `{ name, code, capacity?, program_id, academic_year_id?, class_teacher_id?, room_id? }`. Filters: `program_id`, `academic_year_id`. 409 duplicate code; 422 on unknown FK. (Students gained an optional `section_id`.)

## Timetable — `timetable:{read,create,update,delete}`
- `GET/POST /timetable-slots`, `.../{id}` — `{ section_id, subject_id, teacher_id?, room_id?, academic_year_id?, day_of_week (0=Mon..6=Sun), start_time, end_time, label? }`.
- Conflict validation: creating/updating a slot whose time overlaps an existing slot on the same day for the **same section, teacher, or room** returns **409 CONFLICT** with a message naming the collision.
- Filters: `section_id`, `teacher_id`, `room_id`, `day_of_week`.

## Attendance — `attendance:{read,create,update,delete}`
- `GET /attendance` — filters `section_id`, `student_id`, `subject_id`, `attendance_date`, `status`.
- `POST /attendance` — single record `{ student_id, attendance_date, status, section_id?, subject_id?, marked_by_teacher_id?, remarks? }`. 409 if a record for (student, date, subject) already exists.
- `POST /attendance/bulk` — `{ section_id, attendance_date, subject_id?, marked_by_teacher_id?, entries:[{ student_id, status, remarks? }] }`. **Upserts** each entry (daily when `subject_id` is null; subject-wise otherwise). Returns the affected records.
- `GET /attendance/summary` — filters `section_id`, `student_id`, `subject_id`, `date_from`, `date_to`. Returns `{ total, present, absent, late, excused, half_day }`.
- `PATCH/DELETE /attendance/{id}`. `status` ∈ present|absent|late|excused|half_day.

## Examinations — `exam:*` (exams/types/schedules/grade scales), `mark:*` (marks/reports)
- `GET/POST /exam-types`, `.../{id}` — `{ name, code, description?, weightage? }`.
- `GET/POST /grade-scales`, `.../{id}` — `{ name, code, description?, is_default, bands:[{ grade, min_percent, max_percent, grade_point? }] }`. Setting `is_default` unsets it elsewhere. PATCH `bands` replaces the whole set.
- `GET/POST /exams`, `.../{id}` — `{ name, code, exam_type_id, academic_year_id?, term_id?, program_id?, grade_scale_id?, start_date?, end_date?, status }`. `status` ∈ draft|scheduled|ongoing|completed|published. Filters: `status`, `exam_type_id`, `academic_year_id`, `program_id`.
- `GET/POST /exam-schedules`, `.../{id}` — `{ exam_id, section_id, subject_id, room_id?, exam_date?, start_time?, end_time?, max_marks, pass_marks }` (a subject sitting). Filters: `exam_id`, `section_id`, `subject_id`.
- `GET /marks` — filters `exam_schedule_id`, `student_id`.
- `POST /marks/bulk` — `{ exam_schedule_id, entries:[{ student_id, marks_obtained?, is_absent, remarks? }] }`. **Upserts** marks; each mark's `grade`/`grade_point` are **computed** from the exam's grade scale (or the institution default). 422 if `marks_obtained > max_marks`.
- `DELETE /marks/{id}`.
- `GET /marks/report/{exam_id}/{student_id}` — a **report card**: `{ exam_id, exam_name, student, subjects:[{ subject_name, max_marks, pass_marks, marks_obtained, grade, passed, ... }], total_max, total_obtained, percentage, overall_grade, result }` where `result` ∈ pass|fail|incomplete.

## Operations meta
- `GET /operations/meta/enums` — `{ attendance_statuses, days_of_week, exam_statuses, calendar_event_types, room_types }`.

---

# Academix API Contract — Phase 4 (Administration & Finance)

Shares the Phase 1 conventions (envelopes, list params, error codes, tenant scoping). All list
endpoints support `page`, `page_size`, `sort`, `search` plus the noted filters; all resources are
soft-deletable. Money is a number; dates/times are ISO strings.

## Fees — `feecategory / feestructure / concession / feeassignment / payment`
- `GET/POST /fee-categories`, `.../{id}` — `{ name, code, description?, category_type }` (tuition|hostel|transport|exam|other).
- `GET/POST /fee-structures`, `.../{id}` — `{ name, code, description?, program_id?, academic_year_id?, fine_per_day, items:[{ fee_category_id, amount, label? }] }`. Out includes computed `total`.
- `GET/POST /concessions`, `.../{id}` — `{ name, code, concession_type (percentage|fixed), value, description? }`.
- `GET/POST /student-fee-assignments`, `.../{id}` — `{ student_id, fee_structure_id?, academic_year_id?, concession_id?, total_amount?, installments?:[{ label?, due_date?, amount }] }`. Out computes `concession_amount`, `net_amount`, `amount_paid`, **`balance`**, **`fine`** (overdue days × structure `fine_per_day`), derived `status`, and `installments`. Filters: `student_id`, `status`, `source_module`. (Hostel/transport charges appear here with `source_module` = hostel|transport.)
- `GET /fee-payments` (filter `assignment_id`), `POST /fee-payments` — `{ student_fee_assignment_id, installment_id?, amount, payment_date?, method, reference?, notes? }`; supports **partial payments**, rolls up the assignment/installment status, and mints a `receipt_number`. `GET /fee-payments/{id}/receipt` → structured receipt `{ receipt_number, student_name, amount, method, assignment_net, assignment_paid, assignment_balance, ... }`.

## Library — `bookcategory / author / publisher / book / bookissue`
- CRUD: `/book-categories`, `/authors`, `/publishers`, `/books` (`{ title, isbn?, edition?, book_category_id?, publisher_id?, author_ids[] }`), `/book-copies` (`{ book_id, accession_number, status, shelf? }`), `/book-reservations`.
- Circulation (`bookissue`): `GET /book-issues` (filters `student_id`, `status`), `POST /book-issues/issue` (`{ book_id? | book_copy_id?, student_id, due_date, fine_per_day? }`) — **409 if no available copy**; sets the copy `issued`. `POST /book-issues/{id}/return` (`{ return_date? }`) — computes **overdue fine = max(0, return−due) × fine_per_day**, frees the copy.
- `GET /library/dashboard` → `{ total_books, total_copies, available, issued, overdue, reservations }`.

## Hostel — `hostelbuilding / hostelroom / hostelallocation`
- CRUD: `/hostel-buildings` (`{ name, code, gender, warden_id?, monthly_fee }`), `/hostel-floors`, `/hostel-rooms` (Out includes computed `available_beds`), `/hostel-beds`.
- `POST /hostel-allocations` — `{ student_id, hostel_bed_id, allocated_date?, fee_amount? }` — **409 if the bed is occupied or the student already has an active allocation**; sets the bed `occupied`; **if `fee_amount` > 0, creates a linked `StudentFeeAssignment` (`source_module=hostel`)**. `POST /hostel-allocations/{id}/vacate` frees the bed.

## Transport — `vehicle / driver / route / transportassignment`
- CRUD: `/vehicles` (`{ registration_number, model?, capacity?, vehicle_type?, status, driver_id? }`), `/drivers` (`{ name, license_number, phone?, status, address? }`), `/routes` (`{ name, code, description?, fare, vehicle_id? }`, Out embeds `stops`), `/route-stops`.
- `POST /transport-assignments` — `{ student_id, route_id, route_stop_id?, start_date?, fee_amount? }` — **409 on a duplicate active assignment for the student**; **`fee_amount` > 0 creates a linked `StudentFeeAssignment` (`source_module=transport`)**. `POST /transport-assignments/{id}/cancel`.

## Inventory & Assets — `assetcategory / vendor / asset / assetallocation / assetmaintenance`
- CRUD: `/asset-categories`, `/vendors`, `/assets` (`{ name, asset_tag, asset_category_id?, vendor_id?, purchase_date?, cost?, quantity, status, location? }`), `/purchase-records`.
- `POST /asset-allocations` — `{ asset_id, allocated_to_type?, allocated_to_name?, allocated_date? }` → sets asset `issued`. `POST /asset-allocations/{id}/return` → asset `available`.
- `POST /asset-maintenance` → asset `maintenance`; `POST /asset-maintenance/{id}/complete` → asset `available`.
- `GET /inventory/dashboard` → `{ total_assets, available, issued, damaged, maintenance, disposed, total_value }`.

## Phase 4 meta
- `GET /finance/meta/enums`, `GET /library/meta/enums`, `GET /facilities/meta/enums`, `GET /inventory/meta/enums` — enum choices for client dropdowns.
