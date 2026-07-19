import { createCrudHooks } from '@/modules/academics/crud';
import { examTypesService } from './exam-types.service';
import type {
  ExamType,
  CreateExamTypeRequest,
  UpdateExamTypeRequest,
  ExamTypeListParams,
} from '@/types/api';

export const {
  keys: examTypeKeys,
  useList: useExamTypes,
  useOne: useExamType,
  useCreate: useCreateExamType,
  useUpdate: useUpdateExamType,
  useDelete: useDeleteExamType,
} = createCrudHooks<
  ExamType,
  CreateExamTypeRequest,
  UpdateExamTypeRequest,
  ExamTypeListParams
>('exam-types', examTypesService);
