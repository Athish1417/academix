import { createCrudHooks } from '@/modules/academics/crud';
import { driversService } from './drivers.service';
import type {
  Driver,
  CreateDriverRequest,
  UpdateDriverRequest,
  DriverListParams,
} from '@/types/api';

export const {
  keys: driverKeys,
  useList: useDrivers,
  useOne: useDriver,
  useCreate: useCreateDriver,
  useUpdate: useUpdateDriver,
  useDelete: useDeleteDriver,
} = createCrudHooks<
  Driver,
  CreateDriverRequest,
  UpdateDriverRequest,
  DriverListParams
>('drivers', driversService);
