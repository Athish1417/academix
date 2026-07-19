import { createCrudHooks } from '@/modules/academics/crud';
import { feeStructuresService } from './fee-structures.service';
import type {
  FeeStructure,
  CreateFeeStructureRequest,
  UpdateFeeStructureRequest,
  FeeStructureListParams,
} from '@/types/api';

export const {
  keys: feeStructureKeys,
  useList: useFeeStructures,
  useOne: useFeeStructure,
  useCreate: useCreateFeeStructure,
  useUpdate: useUpdateFeeStructure,
  useDelete: useDeleteFeeStructure,
} = createCrudHooks<
  FeeStructure,
  CreateFeeStructureRequest,
  UpdateFeeStructureRequest,
  FeeStructureListParams
>('fee-structures', feeStructuresService);
