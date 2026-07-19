import { createCrudService } from '@/modules/academics/crud';
import type {
  Vendor,
  CreateVendorRequest,
  UpdateVendorRequest,
} from '@/types/api';

export const vendorsService = createCrudService<
  Vendor,
  CreateVendorRequest,
  UpdateVendorRequest
>('/vendors');
