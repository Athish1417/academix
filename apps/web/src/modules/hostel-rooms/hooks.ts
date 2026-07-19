import { createCrudHooks } from '@/modules/academics/crud';
import { hostelRoomsService } from './hostel-rooms.service';
import type {
  HostelRoom,
  CreateHostelRoomRequest,
  UpdateHostelRoomRequest,
  HostelRoomListParams,
} from '@/types/api';

export const {
  keys: hostelRoomKeys,
  useList: useHostelRooms,
  useOne: useHostelRoom,
  useCreate: useCreateHostelRoom,
  useUpdate: useUpdateHostelRoom,
  useDelete: useDeleteHostelRoom,
} = createCrudHooks<
  HostelRoom,
  CreateHostelRoomRequest,
  UpdateHostelRoomRequest,
  HostelRoomListParams
>('hostel-rooms', hostelRoomsService);
