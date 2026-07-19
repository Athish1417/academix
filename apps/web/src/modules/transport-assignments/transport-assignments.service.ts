/** Service for the action-based transport assignments module. */
import { createCrudService } from '@/modules/academics/crud';
import { postOne } from '@/services/api';
import type {
  TransportAssignment,
  TransportAssignCreateRequest,
  TransportCancelRequest,
} from '@/types/api';

const base = createCrudService<
  TransportAssignment,
  TransportAssignCreateRequest,
  never
>('/transport-assignments');

export const transportAssignmentsService = {
  /** Paginated list of transport assignments. */
  list: base.list,
  /** Hard-delete an assignment. */
  remove: base.remove,
  /** Assign a student to a route (creates a linked fee assignment). */
  assign: (body: TransportAssignCreateRequest) =>
    postOne<TransportAssignment, TransportAssignCreateRequest>(
      '/transport-assignments',
      body,
    ),
  /** Cancel an active assignment. */
  cancel: (id: string, body: TransportCancelRequest = {}) =>
    postOne<TransportAssignment, TransportCancelRequest>(
      `/transport-assignments/${id}/cancel`,
      body,
    ),
};
