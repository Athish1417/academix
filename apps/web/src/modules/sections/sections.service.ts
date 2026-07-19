import { createCrudService } from '@/modules/academics/crud';
import type {
  Section,
  CreateSectionRequest,
  UpdateSectionRequest,
} from '@/types/api';

export const sectionsService = createCrudService<
  Section,
  CreateSectionRequest,
  UpdateSectionRequest
>('/sections');
