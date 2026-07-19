/** React Query hooks for the Asset Allocations module. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AssetAllocationListParams,
  AssetReturnRequest,
} from '@/types/api';
import { assetAllocationsService } from './asset-allocations.service';

/** Paginated asset allocations. */
export function useAssetAllocations(params: AssetAllocationListParams) {
  return useQuery({
    queryKey: ['asset-allocations', 'list', params],
    queryFn: () => assetAllocationsService.list(params),
  });
}

/** Allocate an asset; refreshes allocation lists on success. */
export function useAllocateAsset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: assetAllocationsService.allocate,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['asset-allocations'] }),
  });
}

/** Return an allocated asset; refreshes allocation lists on success. */
export function useReturnAsset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body?: AssetReturnRequest }) =>
      assetAllocationsService.returnAsset(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['asset-allocations'] }),
  });
}

/** Delete an allocation record; refreshes allocation lists on success. */
export function useDeleteAssetAllocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => assetAllocationsService.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['asset-allocations'] }),
  });
}
