import { createCrudService } from '@/modules/academics/crud';
import type {
  Concession,
  CreateConcessionRequest,
  UpdateConcessionRequest,
} from '@/types/api';

export const concessionsService = createCrudService<
  Concession,
  CreateConcessionRequest,
  UpdateConcessionRequest
>('/concessions');
