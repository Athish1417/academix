import { createCrudService } from '@/modules/academics/crud';
import type {
  HostelBuilding,
  CreateHostelBuildingRequest,
  UpdateHostelBuildingRequest,
} from '@/types/api';

export const hostelBuildingsService = createCrudService<
  HostelBuilding,
  CreateHostelBuildingRequest,
  UpdateHostelBuildingRequest
>('/hostel-buildings');
