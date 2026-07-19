import { createCrudHooks } from '@/modules/academics/crud';
import { roomsService } from './rooms.service';
import type {
  Room,
  CreateRoomRequest,
  UpdateRoomRequest,
  RoomListParams,
} from '@/types/api';

export const {
  keys: roomKeys,
  useList: useRooms,
  useOne: useRoom,
  useCreate: useCreateRoom,
  useUpdate: useUpdateRoom,
  useDelete: useDeleteRoom,
} = createCrudHooks<
  Room,
  CreateRoomRequest,
  UpdateRoomRequest,
  RoomListParams
>('rooms', roomsService);
