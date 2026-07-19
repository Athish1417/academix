import { createCrudHooks } from '@/modules/academics/crud';
import { hostelBedsService } from './hostel-beds.service';
import type {
  HostelBed,
  CreateHostelBedRequest,
  UpdateHostelBedRequest,
  HostelBedListParams,
} from '@/types/api';

export const {
  keys: hostelBedKeys,
  useList: useHostelBeds,
  useOne: useHostelBed,
  useCreate: useCreateHostelBed,
  useUpdate: useUpdateHostelBed,
  useDelete: useDeleteHostelBed,
} = createCrudHooks<
  HostelBed,
  CreateHostelBedRequest,
  UpdateHostelBedRequest,
  HostelBedListParams
>('hostel-beds', hostelBedsService);
