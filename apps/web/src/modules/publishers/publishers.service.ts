import { createCrudService } from '@/modules/academics/crud';
import type {
  Publisher,
  CreatePublisherRequest,
  UpdatePublisherRequest,
} from '@/types/api';

export const publishersService = createCrudService<
  Publisher,
  CreatePublisherRequest,
  UpdatePublisherRequest
>('/publishers');
