import { createCrudService } from '@/modules/academics/crud';
import type {
  Driver,
  CreateDriverRequest,
  UpdateDriverRequest,
} from '@/types/api';

export const driversService = createCrudService<
  Driver,
  CreateDriverRequest,
  UpdateDriverRequest
>('/drivers');
