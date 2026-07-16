import { createCrudService } from '@/modules/academics/crud';
import type {
  Parent,
  CreateParentRequest,
  UpdateParentRequest,
} from '@/types/api';

export const parentsService = createCrudService<
  Parent,
  CreateParentRequest,
  UpdateParentRequest
>('/parents');
