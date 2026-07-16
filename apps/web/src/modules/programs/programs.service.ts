import { createCrudService } from '@/modules/academics/crud';
import type {
  Program,
  CreateProgramRequest,
  UpdateProgramRequest,
} from '@/types/api';

export const programsService = createCrudService<
  Program,
  CreateProgramRequest,
  UpdateProgramRequest
>('/programs');
