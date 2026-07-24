# Authentication & Identity Model

This document describes Academix's production-oriented authentication data model,
the institution relationship every account is scoped to, and the planned
integration point for Email OTP. It reflects **Task 2 — Prepare Authentication
for Real Institutions**.

> **Scope note:** Email OTP is **not implemented**. The current, supported login
> is email + password → JWT → dashboard, exactly as before. The changes here
> prepare the model so OTP (and other production concerns) can be added without
> reworking the schema or the frontend.

---

## 1. Login flow (unchanged)

```
Email + Password  →  POST /api/v1/auth/login  →  JWT (access + refresh)  →  Dashboard
```

- `POST /auth/login` verifies the password (bcrypt) and issues a short-lived
  access token plus a rotating refresh token.
- `POST /auth/refresh` rotates the refresh token (with reuse detection).
- `POST /auth/logout` revokes the presented refresh token.
- `GET /auth/me` returns the current user.

No change to request/response shapes that the frontend already depended on — the
login response only **gains** fields (see §4).

---

## 2. User model

`apps/api/app/models/user.py`. A **User** is a login account. Existing fields
that the login flow and frontend rely on are retained; production identity
fields are added alongside them.

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid | PK |
| `email` | string, **NOT NULL** | Login credential. Unique per institution. |
| `full_name` | string, **NOT NULL** | Display name. Derived from first+last when not supplied. |
| `first_name` / `last_name` | string, nullable | Structured name. |
| `official_email` | string, nullable | Institution-issued address (defaults to `email` on create). |
| `personal_email` | string, nullable | Optional personal contact. |
| `phone` | string, nullable | |
| `employee_id` | string, nullable | Teachers/staff. Unique per institution. |
| `student_registration_number` | string, nullable | Students. Unique per institution. |
| `gender` | string, nullable | `male` \| `female` \| `other`. |
| `date_of_birth` | date, nullable | |
| `address` | string, nullable | |
| `role_id` | uuid FK → `roles.id`, nullable | **Primary** role. RBAC still uses the many-to-many `roles`. |
| `department_id` | uuid FK → `departments.id`, nullable | Optional home department (staff/HODs). |
| `status` | string | `active` \| `inactive` \| `suspended` (default `active`). |
| `email_verified` | bool | Default `false`. Groundwork for OTP / email verification. |
| `is_super_admin` | bool | Bypasses permission checks. |
| `last_login_at` | datetime, nullable | The "last login" timestamp, set on every successful login. |
| `profile_photo` | string, nullable | Canonical avatar URL. |
| `avatar_url` | string, nullable | Retained for the frontend; mirrors `profile_photo`. |
| `hashed_password` | string, **NOT NULL** | bcrypt hash. |
| `institution_id` | uuid FK → `institutions.id`, **NOT NULL** | Tenant scope (`TenantMixin`). |

Plus the shared mixin columns: `created_at`, `updated_at`, `deleted_at`,
`is_active`, and audit `created_by` / `updated_by` / `deleted_by`.

**`status` ↔ `is_active`.** `is_active` is kept coherent with `status`
(`active` ⇔ `True`) so the established login guard and soft-delete behavior keep
working. Login rejects a user that is not active (`is_active` false **or**
`status != "active"`).

**Primary role vs RBAC.** `role_id` gives each user a single headline role
(convenient for UI and reporting). Permission evaluation is unchanged — it is the
union of permissions across the many-to-many `roles`, exposed as `permissions`.

**No field removals.** Existing columns were preserved; `email`, `full_name`,
`avatar_url`, and `last_login_at` remain the canonical values the frontend reads.

---

## 3. Institution relationship

`apps/api/app/models/institution.py`. Every user belongs to **exactly one**
institution — enforced by `users.institution_id` being **NOT NULL** with a FK to
`institutions.id` (`ON DELETE CASCADE`). There is no path to create a user
without an institution: the API always scopes creation to the caller's tenant,
and the seeder assigns every account to the demo institution.

**Institution** fields:

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid | PK |
| `name` | string, NOT NULL | Unique. |
| `code` | string, nullable | Short code (e.g. `DEMO`). |
| `official_email` | string, nullable | Official contact. |
| `email` | string, nullable | General contact. |
| `phone` | string, nullable | |
| `website` | string, nullable | |
| `address` | string, nullable | |
| `logo` | string, nullable | |
| `status` | string | `active` \| `inactive` \| `suspended`. |
| `created_at` | datetime | From `TimestampMixin`. |

Roles, and all domain records, are likewise tenant-scoped via `institution_id`.

The login / `/me` response embeds a compact `institution` object
(`id, name, code, logo`) so the client can render institution branding without a
second request.

---

## 4. Login response contract

`POST /auth/login` (and `/auth/refresh`) return the token bundle plus a `user`
object that now includes everything the task requires:

- **User** — identity fields (`email`, `full_name`, `first_name`, `last_name`,
  `official_email`, `employee_id`, `student_registration_number`, `status`,
  `email_verified`, …).
- **Role** — `role` (the primary role) plus `roles` (full RBAC set).
- **Institution** — `institution` (compact reference).
- **Permissions** — `permissions` (flat list of `resource:action` codes).

These are **additive**; no previously returned field changed shape, so the
existing frontend continues to work. See `docs/API_CONTRACT.md` → *Auth* /
*User object* for the exact JSON.

---

## 5. Future Email OTP integration point

OTP is deliberately **not built yet**. The scaffolding for plugging it in:

- **Config flag** — `settings.OTP_ENABLED` (default `False`), with
  `OTP_CODE_LENGTH` / `OTP_EXPIRY_SECONDS` (`apps/api/app/core/config.py`).
- **Single branch point** — `AuthService.login()` calls
  `AuthService._require_second_factor(user)` **after** password verification and
  **before** issuing tokens (`apps/api/app/services/auth_service.py`). While
  `OTP_ENABLED` is `False` this is a no-op; the flow is byte-for-byte the current
  behavior. If the flag is enabled before the feature exists, it fails closed.
- **Verification state** — `User.email_verified` already exists to record that a
  user's email/second factor has been confirmed.

**When OTP is implemented**, the intended shape (not yet present):

1. Add an `OtpService` (generate/store/verify a hashed one-time code, honoring
   `OTP_CODE_LENGTH` / `OTP_EXPIRY_SECONDS`) and a delivery adapter (email).
2. In `login()`, when `OTP_ENABLED`, return an **"OTP required"** challenge
   instead of tokens (password check stays exactly as-is).
3. Add `POST /auth/verify-otp { email, code }` that validates the code, sets
   `email_verified = True` if appropriate, and then issues the same token bundle
   via the existing `_build_token_response`.

Because the password step and the token-issuing step are untouched, adding OTP is
localized to the `_require_second_factor` hook and one new endpoint — no data
model or frontend redesign required.

---

## 6. Seed data

`python -m app.database.seed` (idempotent) creates the demo institution
**Academix Demo School** and links every account to it:

| Login | Role | Password |
|-------|------|----------|
| `chairman@academix.dev` | Chairman (super admin) | `Academix@123` |
| `principal@academix.dev` | Principal | `Academix@123` |
| `teacher@academix.dev` | Teacher | `Academix@123` |
| `student@academix.dev` | Student | `Academix@123` |
| `parent@academix.dev` | Parent | `Academix@123` |

Each seeded user has structured name, `official_email`, `status = active`,
`email_verified = true`, a primary `role_id`, and (for staff/students) an
`employee_id` / `student_registration_number`.
