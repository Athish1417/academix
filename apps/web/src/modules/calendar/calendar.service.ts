import { createCrudService } from '@/modules/academics/crud';
import type {
  CalendarEvent,
  CreateCalendarEventRequest,
  UpdateCalendarEventRequest,
} from '@/types/api';

export const calendarEventsService = createCrudService<
  CalendarEvent,
  CreateCalendarEventRequest,
  UpdateCalendarEventRequest
>('/calendar-events');
