import { createCrudService } from '@/modules/academics/crud';
import type {
  RouteStop,
  CreateRouteStopRequest,
  UpdateRouteStopRequest,
} from '@/types/api';

export const routeStopsService = createCrudService<
  RouteStop,
  CreateRouteStopRequest,
  UpdateRouteStopRequest
>('/route-stops');
