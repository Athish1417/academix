import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createCrudHooks } from '@/modules/academics/crud';
import { assetMaintenanceService } from './asset-maintenance.service';
import type {
  AssetMaintenance,
  CreateAssetMaintenanceRequest,
  UpdateAssetMaintenanceRequest,
  AssetMaintenanceListParams,
} from '@/types/api';

export const {
  keys: assetMaintenanceKeys,
  useList: useAssetMaintenanceList,
  useOne: useAssetMaintenance,
  useCreate: useCreateAssetMaintenance,
  useUpdate: useUpdateAssetMaintenance,
  useDelete: useDeleteAssetMaintenance,
} = createCrudHooks<
  AssetMaintenance,
  CreateAssetMaintenanceRequest,
  UpdateAssetMaintenanceRequest,
  AssetMaintenanceListParams
>('asset-maintenance', assetMaintenanceService);

/** Mark a maintenance record as completed; refreshes lists on success. */
export function useCompleteAssetMaintenance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => assetMaintenanceService.complete(id),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: assetMaintenanceKeys.all }),
  });
}
