import { createCrudService } from '@/modules/academics/crud';
import type {
  Teacher,
  CreateTeacherRequest,
  UpdateTeacherRequest,
} from '@/types/api';

export const teachersService = createCrudService<
  Teacher,
  CreateTeacherRequest,
  UpdateTeacherRequest
>('/teachers');
