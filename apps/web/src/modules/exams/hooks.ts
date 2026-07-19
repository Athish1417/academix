import { createCrudHooks } from '@/modules/academics/crud';
import { examsService } from './exams.service';
import type {
  Exam,
  CreateExamRequest,
  UpdateExamRequest,
  ExamListParams,
} from '@/types/api';

export const {
  keys: examKeys,
  useList: useExams,
  useOne: useExam,
  useCreate: useCreateExam,
  useUpdate: useUpdateExam,
  useDelete: useDeleteExam,
} = createCrudHooks<
  Exam,
  CreateExamRequest,
  UpdateExamRequest,
  ExamListParams
>('exams', examsService);
