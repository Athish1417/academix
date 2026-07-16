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
