import { createCrudHooks } from '@/modules/academics/crud';
import { hostelFloorsService } from './hostel-floors.service';
import type {
  HostelFloor,
  CreateHostelFloorRequest,
  UpdateHostelFloorRequest,
  HostelFloorListParams,
} from '@/types/api';

export const {
  keys: hostelFloorKeys,
  useList: useHostelFloors,
  useOne: useHostelFloor,
  useCreate: useCreateHostelFloor,
  useUpdate: useUpdateHostelFloor,
  useDelete: useDeleteHostelFloor,
} = createCrudHooks<
  HostelFloor,
  CreateHostelFloorRequest,
  UpdateHostelFloorRequest,
  HostelFloorListParams
>('hostel-floors', hostelFloorsService);
