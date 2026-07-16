/**
 * API types — mirror docs/API_CONTRACT.md exactly.
 */

/** Single-resource success envelope. */
export interface ApiResponse<T> {
  data: T;
}

/** Collection pagination metadata. */
export interface PageMeta {
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
}

/** Paginated collection envelope. */
export interface PaginatedResponse<T> {
  data: T[];
  meta: PageMeta;
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'INTERNAL';

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: ApiErrorDetail[];
    request_id?: string;
  };
}

/** Compact role reference embedded on a User. */
export interface RoleRef {
  id: string;
  name: string;
  label: string;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  is_active: boolean;
  is_super_admin: boolean;
  roles: RoleRef[];
  permissions: string[];
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Role {
  id: string;
  name: string;
  label: string;
  description: string | null;
  is_system: boolean;
  user_count: number;
  permissions: string[];
  created_at: string;
  updated_at: string;
}

export interface Permission {
  id: string;
  code: string;
  resource: string;
  action: string;
  label: string;
}

/* ----- Auth payloads ----- */

export interface LoginRequest {
  email: string;
  password: string;
}

export interface TokenBundle {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

/* ----- User mutations ----- */

export interface CreateUserRequest {
  email: string;
  full_name: string;
  password: string;
  phone?: string;
  role_ids: string[];
  is_active: boolean;
}

export interface UpdateUserRequest {
  full_name?: string;
  phone?: string | null;
  is_active?: boolean;
  role_ids?: string[];
}

export interface ResetPasswordRequest {
  new_password: string;
}

/* ----- Role mutations ----- */

export interface CreateRoleRequest {
  name: string;
  label: string;
  description?: string;
  permission_ids: string[];
}

export interface UpdateRoleRequest {
  label?: string;
  description?: string;
  permission_ids?: string[];
}

/* ----- List query params ----- */

export interface ListParams {
  page?: number;
  page_size?: number;
  sort?: string;
  search?: string;
}

export interface UserListParams extends ListParams {
  role?: string;
  is_active?: boolean;
}
