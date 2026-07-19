import { createCrudHooks } from '@/modules/academics/crud';
import { examSchedulesService } from './exam-schedules.service';
import type {
  ExamSchedule,
  CreateExamScheduleRequest,
  UpdateExamScheduleRequest,
  ExamScheduleListParams,
} from '@/types/api';

export const {
  keys: examScheduleKeys,
  useList: useExamSchedules,
  useOne: useExamSchedule,
  useCreate: useCreateExamSchedule,
  useUpdate: useUpdateExamSchedule,
  useDelete: useDeleteExamSchedule,
} = createCrudHooks<
  ExamSchedule,
  CreateExamScheduleRequest,
  UpdateExamScheduleRequest,
  ExamScheduleListParams
>('exam-schedules', examSchedulesService);
