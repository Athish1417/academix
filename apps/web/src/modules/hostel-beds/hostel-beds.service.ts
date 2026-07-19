import { createCrudService } from '@/modules/academics/crud';
import type {
  HostelBed,
  CreateHostelBedRequest,
  UpdateHostelBedRequest,
} from '@/types/api';

export const hostelBedsService = createCrudService<
  HostelBed,
  CreateHostelBedRequest,
  UpdateHostelBedRequest
>('/hostel-beds');
