import { createCrudService } from '@/modules/academics/crud';
import type {
  ExamSchedule,
  CreateExamScheduleRequest,
  UpdateExamScheduleRequest,
} from '@/types/api';

export const examSchedulesService = createCrudService<
  ExamSchedule,
  CreateExamScheduleRequest,
  UpdateExamScheduleRequest
>('/exam-schedules');
