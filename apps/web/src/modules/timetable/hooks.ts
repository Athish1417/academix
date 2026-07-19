import { createCrudHooks } from '@/modules/academics/crud';
import { timetableService } from './timetable.service';
import type {
  TimetableSlot,
  CreateTimetableSlotRequest,
  UpdateTimetableSlotRequest,
  TimetableListParams,
} from '@/types/api';

export const {
  keys: timetableKeys,
  useList: useTimetableSlots,
  useOne: useTimetableSlot,
  useCreate: useCreateTimetableSlot,
  useUpdate: useUpdateTimetableSlot,
  useDelete: useDeleteTimetableSlot,
} = createCrudHooks<
  TimetableSlot,
  CreateTimetableSlotRequest,
  UpdateTimetableSlotRequest,
  TimetableListParams
>('timetable-slots', timetableService);
