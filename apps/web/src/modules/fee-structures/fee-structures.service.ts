import { createCrudService } from '@/modules/academics/crud';
import type {
  FeeStructure,
  CreateFeeStructureRequest,
  UpdateFeeStructureRequest,
} from '@/types/api';

export const feeStructuresService = createCrudService<
  FeeStructure,
  CreateFeeStructureRequest,
  UpdateFeeStructureRequest
>('/fee-structures');
