import { createCrudService } from '@/modules/academics/crud';
import { deleteVoid, postOne } from '@/services/api';
import type {
  Department,
  CreateDepartmentRequest,
  UpdateDepartmentRequest,
} from '@/types/api';

const base = createCrudService<
  Department,
  CreateDepartmentRequest,
  UpdateDepartmentRequest
>('/departments');

export const departmentsService = {
  ...base,
  /** Soft delete; `force` unlinks assigned users first. */
  remove: (id: string, force = false) =>
    deleteVoid(
      `/departments/${id}`,
      force ? { params: { force: true } } : undefined,
    ),
  activate: (id: string) => postOne<Department>(`/departments/${id}/activate`),
  deactivate: (id: string) =>
    postOne<Department>(`/departments/${id}/deactivate`),
  restore: (id: string) => postOne<Department>(`/departments/${id}/restore`),
};
