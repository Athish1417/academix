import { createCrudService } from '@/modules/academics/crud';
import type {
  TimetableSlot,
  CreateTimetableSlotRequest,
  UpdateTimetableSlotRequest,
} from '@/types/api';

export const timetableService = createCrudService<
  TimetableSlot,
  CreateTimetableSlotRequest,
  UpdateTimetableSlotRequest
>('/timetable-slots');
