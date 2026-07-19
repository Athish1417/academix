import { createCrudService } from '@/modules/academics/crud';
import { postOne } from '@/services/api';
import type {
  HostelAllocation,
  HostelAllocationCreateRequest,
  HostelVacateRequest,
} from '@/types/api';

export const hostelAllocationsService = createCrudService<
  HostelAllocation,
  HostelAllocationCreateRequest,
  never
>('/hostel-allocations');

/** Action endpoint: mark an active allocation as vacated. */
export function vacateAllocation(
  id: string,
  body: HostelVacateRequest = {},
): Promise<HostelAllocation> {
  return postOne<HostelAllocation, HostelVacateRequest>(
    `/hostel-allocations/${id}/vacate`,
    body,
  );
}
