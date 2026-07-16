import { createCrudService } from '@/modules/academics/crud';
import type {
  Department,
  CreateDepartmentRequest,
  UpdateDepartmentRequest,
} from '@/types/api';

export const departmentsService = createCrudService<
  Department,
  CreateDepartmentRequest,
  UpdateDepartmentRequest
>('/departments');
