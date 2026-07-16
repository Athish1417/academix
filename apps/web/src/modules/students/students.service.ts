import { createCrudService } from '@/modules/academics/crud';
import type {
  Student,
  CreateStudentRequest,
  UpdateStudentRequest,
} from '@/types/api';

export const studentsService = createCrudService<
  Student,
  CreateStudentRequest,
  UpdateStudentRequest
>('/students');
