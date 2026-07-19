import { createCrudHooks } from '@/modules/academics/crud';
import { routeStopsService } from './route-stops.service';
import type {
  RouteStop,
  CreateRouteStopRequest,
  UpdateRouteStopRequest,
  RouteStopListParams,
} from '@/types/api';

export const {
  keys: routeStopKeys,
  useList: useRouteStops,
  useOne: useRouteStop,
  useCreate: useCreateRouteStop,
  useUpdate: useUpdateRouteStop,
  useDelete: useDeleteRouteStop,
} = createCrudHooks<
  RouteStop,
  CreateRouteStopRequest,
  UpdateRouteStopRequest,
  RouteStopListParams
>('route-stops', routeStopsService);
