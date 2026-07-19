import { createCrudHooks } from '@/modules/academics/crud';
import { routesService } from './routes.service';
import type {
  Route,
  CreateRouteRequest,
  UpdateRouteRequest,
  RouteListParams,
} from '@/types/api';

export const {
  keys: routeKeys,
  useList: useRoutes,
  useOne: useRoute,
  useCreate: useCreateRoute,
  useUpdate: useUpdateRoute,
  useDelete: useDeleteRoute,
} = createCrudHooks<
  Route,
  CreateRouteRequest,
  UpdateRouteRequest,
  RouteListParams
>('routes', routesService);
