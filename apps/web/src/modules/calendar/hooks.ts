import { createCrudHooks } from '@/modules/academics/crud';
import { calendarEventsService } from './calendar.service';
import type {
  CalendarEvent,
  CreateCalendarEventRequest,
  UpdateCalendarEventRequest,
  CalendarEventListParams,
} from '@/types/api';

export const {
  keys: calendarEventKeys,
  useList: useCalendarEvents,
  useOne: useCalendarEvent,
  useCreate: useCreateCalendarEvent,
  useUpdate: useUpdateCalendarEvent,
  useDelete: useDeleteCalendarEvent,
} = createCrudHooks<
  CalendarEvent,
  CreateCalendarEventRequest,
  UpdateCalendarEventRequest,
  CalendarEventListParams
>('calendar-events', calendarEventsService);
