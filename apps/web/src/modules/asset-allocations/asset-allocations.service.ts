/** Service for the action-based Asset Allocations module: allocate & return. */
import { getPage, postOne, deleteVoid } from '@/services/api';
import type {
  AssetAllocation,
  AssetAllocationCreateRequest,
  AssetAllocationListParams,
  AssetReturnRequest,
} from '@/types/api';

export const assetAllocationsService = {
  /** Paginated list of asset allocations. */
  list: (params: AssetAllocationListParams) =>
    getPage<AssetAllocation>('/asset-allocations', { params }),

  /** Allocate an asset to a person/room/user. */
  allocate: (body: AssetAllocationCreateRequest) =>
    postOne<AssetAllocation, AssetAllocationCreateRequest>(
      '/asset-allocations',
      body,
    ),

  /** Mark an allocated asset as returned. */
  returnAsset: (id: string, body: AssetReturnRequest = {}) =>
    postOne<AssetAllocation, AssetReturnRequest>(
      `/asset-allocations/${id}/return`,
      body,
    ),

  /** Delete an allocation record. */
  remove: (id: string) => deleteVoid(`/asset-allocations/${id}`),
};
