import { getOne, getPage, postOne, patchOne, postVoid, deleteVoid, type Page } from '@/services/api';
import type {
  User,
  CreateUserRequest,
  UpdateUserRequest,
  ResetPasswordRequest,
  UserListParams,
} from '@/types/api';

function toQuery(params: UserListParams): Record<string, unknown> {
  const q: Record<string, unknown> = {
    page: params.page,
    page_size: params.page_size,
  };
  if (params.sort) q.sort = params.sort;
  if (params.search) q.search = params.search;
  if (params.role) q.role = params.role;
  if (typeof params.is_active === 'boolean') q.is_active = params.is_active;
  if (params.department_id) q.department_id = params.department_id;
  if (params.deleted) q.deleted = true;
  return q;
}

export const usersService = {
  list(params: UserListParams): Promise<Page<User>> {
    return getPage<User>('/users', { params: toQuery(params) });
  },
  get(id: string): Promise<User> {
    return getOne<User>(`/users/${id}`);
  },
  create(body: CreateUserRequest): Promise<User> {
    return postOne<User, CreateUserRequest>('/users', body);
  },
  update(id: string, body: UpdateUserRequest): Promise<User> {
    return patchOne<User, UpdateUserRequest>(`/users/${id}`, body);
  },
  resetPassword(id: string, body: ResetPasswordRequest): Promise<void> {
    return postVoid<ResetPasswordRequest>(`/users/${id}/reset-password`, body);
  },
  remove(id: string): Promise<void> {
    return deleteVoid(`/users/${id}`);
  },
  activate(id: string): Promise<User> {
    return postOne<User>(`/users/${id}/activate`);
  },
  deactivate(id: string): Promise<User> {
    return postOne<User>(`/users/${id}/deactivate`);
  },
  restore(id: string): Promise<User> {
    return postOne<User>(`/users/${id}/restore`);
  },
};
