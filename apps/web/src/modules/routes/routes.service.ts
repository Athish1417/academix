import { createCrudService } from '@/modules/academics/crud';
import type {
  Route,
  CreateRouteRequest,
  UpdateRouteRequest,
} from '@/types/api';

export const routesService = createCrudService<
  Route,
  CreateRouteRequest,
  UpdateRouteRequest
>('/routes');
