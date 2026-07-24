import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createCrudHooks } from '@/modules/academics/crud';
import { departmentsService } from './departments.service';
import type {
  Department,
  CreateDepartmentRequest,
  UpdateDepartmentRequest,
  DepartmentListParams,
} from '@/types/api';

export const {
  keys: departmentKeys,
  useList: useDepartments,
  useOne: useDepartment,
  useCreate: useCreateDepartment,
  useUpdate: useUpdateDepartment,
  useDelete: useDeleteDepartment,
} = createCrudHooks<
  Department,
  CreateDepartmentRequest,
  UpdateDepartmentRequest,
  DepartmentListParams
>('departments', departmentsService);

/** Activate / deactivate a department. */
export function useSetDepartmentActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      active
        ? departmentsService.activate(id)
        : departmentsService.deactivate(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: departmentKeys.all }),
  });
}

/** Restore a soft-deleted department. */
export function useRestoreDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => departmentsService.restore(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: departmentKeys.all }),
  });
}

/** Force delete — unlinks assigned users, then soft-deletes. */
export function useForceDeleteDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => departmentsService.remove(id, true),
    onSuccess: () => qc.invalidateQueries({ queryKey: departmentKeys.all }),
  });
}
