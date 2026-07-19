import { createCrudService } from '@/modules/academics/crud';
import type {
  Author,
  CreateAuthorRequest,
  UpdateAuthorRequest,
} from '@/types/api';

export const authorsService = createCrudService<
  Author,
  CreateAuthorRequest,
  UpdateAuthorRequest
>('/authors');
