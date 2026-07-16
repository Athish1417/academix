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
    "user": { /* User object, see below */ }
  }
}
```
401 on bad credentials or inactive user.

### POST `/auth/refresh`
Request: `{ "refresh_token": string }`
Response 200: same shape as login (rotates refresh token). 401 if invalid/revoked/reused.

### POST `/auth/logout`
Request: `{ "refresh_token": string }` — revokes the refresh token. Response 204.

### GET `/auth/me`  (auth required)
Response 200: `{ "data": { /* User object incl. roles + permissions */ } }`

---

## Users  (permission-gated)

### GET `/users` — `user:read`
List with filters: `role`, `is_active`, `search` (name/email).
Returns paginated `User` collection.

### POST `/users` — `user:create`
Request:
```json
{
  "email": "jane@school.edu",
  "full_name": "Jane Doe",
  "password": "string (min 8)",
  "phone": "string?",
  "role_ids": ["uuid", ...],
  "is_active": true
}
```
Response 201: `{ "data": User }`. 409 if email exists in tenant.

### GET `/users/{id}` — `user:read`
Response 200: `{ "data": User }`. 404 if not found.

### PATCH `/users/{id}` — `user:update`
Request (all optional): `full_name`, `phone`, `is_active`, `role_ids`.
Response 200: `{ "data": User }`.

### POST `/users/{id}/reset-password` — `user:update`
Request: `{ "new_password": "string (min 8)" }`. Response 204.

### DELETE `/users/{id}` — `user:delete`
Soft delete. Response 204. Cannot delete self or last super admin (409).

### User object
```json
{
  "id": "uuid",
  "email": "jane@school.edu",
  "full_name": "Jane Doe",
  "phone": "+1...",
  "avatar_url": null,
  "is_active": true,
  "is_super_admin": false,
  "roles": [ { "id": "uuid", "name": "teacher", "label": "Teacher" } ],
  "permissions": ["student:read", "attendance:mark", ...],
  "last_login_at": "2026-07-15T10:00:00Z",
  "created_at": "...",
  "updated_at": "..."
}
```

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
