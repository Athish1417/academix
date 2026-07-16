import { getOne, getPage, postOne, patchOne, deleteVoid, type Page } from '@/services/api';
import { api } from '@/services/axios';
import type {
  Role,
  Permission,
  CreateRoleRequest,
  UpdateRoleRequest,
  ListParams,
  ApiResponse,
} from '@/types/api';

export const rolesService = {
  list(params: ListParams = {}): Promise<Page<Role>> {
    return getPage<Role>('/roles', {
      params: { page: params.page ?? 1, page_size: params.page_size ?? 100, ...params },
    });
  },
  get(id: string): Promise<Role> {
    return getOne<Role>(`/roles/${id}`);
  },
  create(body: CreateRoleRequest): Promise<Role> {
    return postOne<Role, CreateRoleRequest>('/roles', body);
  },
  update(id: string, body: UpdateRoleRequest): Promise<Role> {
    return patchOne<Role, UpdateRoleRequest>(`/roles/${id}`, body);
  },
  remove(id: string): Promise<void> {
    return deleteVoid(`/roles/${id}`);
  },
  async permissions(): Promise<Permission[]> {
    // /permissions returns a flat { data: Permission[] } (non-paginated).
    const res = await api.get<ApiResponse<Permission[]>>('/permissions');
    return res.data.data;
  },
};
