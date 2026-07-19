import { createCrudService } from '@/modules/academics/crud';
import type {
  Vehicle,
  CreateVehicleRequest,
  UpdateVehicleRequest,
} from '@/types/api';

export const vehiclesService = createCrudService<
  Vehicle,
  CreateVehicleRequest,
  UpdateVehicleRequest
>('/vehicles');
