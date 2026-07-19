import { createCrudService } from '@/modules/academics/crud';
import { postOne } from '@/services/api';
import type {
  AssetMaintenance,
  CreateAssetMaintenanceRequest,
  UpdateAssetMaintenanceRequest,
} from '@/types/api';

const crud = createCrudService<
  AssetMaintenance,
  CreateAssetMaintenanceRequest,
  UpdateAssetMaintenanceRequest
>('/asset-maintenance');

export const assetMaintenanceService = {
  ...crud,
  /** Mark a maintenance record as completed. */
  complete: (id: string) =>
    postOne<AssetMaintenance>(`/asset-maintenance/${id}/complete`),
};
