import { createCrudService } from '@/modules/academics/crud';
import type {
  Room,
  CreateRoomRequest,
  UpdateRoomRequest,
} from '@/types/api';

export const roomsService = createCrudService<
  Room,
  CreateRoomRequest,
  UpdateRoomRequest
>('/rooms');
