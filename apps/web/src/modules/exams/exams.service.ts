import { createCrudService } from '@/modules/academics/crud';
import type {
  Exam,
  CreateExamRequest,
  UpdateExamRequest,
} from '@/types/api';

export const examsService = createCrudService<
  Exam,
  CreateExamRequest,
  UpdateExamRequest
>('/exams');
