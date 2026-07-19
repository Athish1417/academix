import { createCrudService } from '@/modules/academics/crud';
import type {
  HostelFloor,
  CreateHostelFloorRequest,
  UpdateHostelFloorRequest,
} from '@/types/api';

export const hostelFloorsService = createCrudService<
  HostelFloor,
  CreateHostelFloorRequest,
  UpdateHostelFloorRequest
>('/hostel-floors');
