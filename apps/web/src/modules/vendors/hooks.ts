import { createCrudHooks } from '@/modules/academics/crud';
import { vendorsService } from './vendors.service';
import type {
  Vendor,
  CreateVendorRequest,
  UpdateVendorRequest,
  VendorListParams,
} from '@/types/api';

export const {
  keys: vendorKeys,
  useList: useVendors,
  useOne: useVendor,
  useCreate: useCreateVendor,
  useUpdate: useUpdateVendor,
  useDelete: useDeleteVendor,
} = createCrudHooks<
  Vendor,
  CreateVendorRequest,
  UpdateVendorRequest,
  VendorListParams
>('vendors', vendorsService);
