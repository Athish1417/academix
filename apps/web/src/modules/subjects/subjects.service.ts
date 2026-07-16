import { createCrudService } from '@/modules/academics/crud';
import type {
  Subject,
  CreateSubjectRequest,
  UpdateSubjectRequest,
} from '@/types/api';

export const subjectsService = createCrudService<
  Subject,
  CreateSubjectRequest,
  UpdateSubjectRequest
>('/subjects');
