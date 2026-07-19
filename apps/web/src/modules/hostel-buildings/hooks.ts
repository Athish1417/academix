import { createCrudHooks } from '@/modules/academics/crud';
import { hostelBuildingsService } from './hostel-buildings.service';
import type {
  HostelBuilding,
  CreateHostelBuildingRequest,
  UpdateHostelBuildingRequest,
  HostelBuildingListParams,
} from '@/types/api';

export const {
  keys: hostelBuildingKeys,
  useList: useHostelBuildings,
  useOne: useHostelBuilding,
  useCreate: useCreateHostelBuilding,
  useUpdate: useUpdateHostelBuilding,
  useDelete: useDeleteHostelBuilding,
} = createCrudHooks<
  HostelBuilding,
  CreateHostelBuildingRequest,
  UpdateHostelBuildingRequest,
  HostelBuildingListParams
>('hostel-buildings', hostelBuildingsService);
