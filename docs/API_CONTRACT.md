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
