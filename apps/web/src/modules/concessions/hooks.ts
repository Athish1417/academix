import { createCrudHooks } from '@/modules/academics/crud';
import { concessionsService } from './concessions.service';
import type {
  Concession,
  CreateConcessionRequest,
  UpdateConcessionRequest,
  ConcessionListParams,
} from '@/types/api';

export const {
  keys: concessionKeys,
  useList: useConcessions,
  useOne: useConcession,
  useCreate: useCreateConcession,
  useUpdate: useUpdateConcession,
  useDelete: useDeleteConcession,
} = createCrudHooks<
  Concession,
  CreateConcessionRequest,
  UpdateConcessionRequest,
  ConcessionListParams
>('concessions', concessionsService);
