import { createCrudService } from '@/modules/academics/crud';
import type {
  ExamType,
  CreateExamTypeRequest,
  UpdateExamTypeRequest,
} from '@/types/api';

export const examTypesService = createCrudService<
  ExamType,
  CreateExamTypeRequest,
  UpdateExamTypeRequest
>('/exam-types');
