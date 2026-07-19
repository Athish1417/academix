import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createCrudHooks } from '@/modules/academics/crud';
import {
  hostelAllocationsService,
  vacateAllocation,
} from './hostel-allocations.service';
import type {
  HostelAllocation,
  HostelAllocationCreateRequest,
  HostelAllocationListParams,
} from '@/types/api';

export const {
  keys: hostelAllocationKeys,
  useList: useHostelAllocations,
  useCreate: useCreateHostelAllocation,
  useDelete: useDeleteHostelAllocation,
} = createCrudHooks<
  HostelAllocation,
  HostelAllocationCreateRequest,
  never,
  HostelAllocationListParams
>('hostel-allocations', hostelAllocationsService);

/** Custom vacate action mutation over POST /hostel-allocations/{id}/vacate. */
export function useVacateHostelAllocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => vacateAllocation(id),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: hostelAllocationKeys.all }),
  });
}
