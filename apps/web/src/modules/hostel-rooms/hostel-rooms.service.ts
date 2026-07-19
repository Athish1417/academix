import { createCrudService } from '@/modules/academics/crud';
import type {
  HostelRoom,
  CreateHostelRoomRequest,
  UpdateHostelRoomRequest,
} from '@/types/api';

export const hostelRoomsService = createCrudService<
  HostelRoom,
  CreateHostelRoomRequest,
  UpdateHostelRoomRequest
>('/hostel-rooms');
