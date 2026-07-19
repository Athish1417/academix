import { createCrudHooks } from '@/modules/academics/crud';
import { vehiclesService } from './vehicles.service';
import type {
  Vehicle,
  CreateVehicleRequest,
  UpdateVehicleRequest,
  VehicleListParams,
} from '@/types/api';

export const {
  keys: vehicleKeys,
  useList: useVehicles,
  useOne: useVehicle,
  useCreate: useCreateVehicle,
  useUpdate: useUpdateVehicle,
  useDelete: useDeleteVehicle,
} = createCrudHooks<
  Vehicle,
  CreateVehicleRequest,
  UpdateVehicleRequest,
  VehicleListParams
>('vehicles', vehiclesService);
