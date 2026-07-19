import { createCrudService } from '@/modules/academics/crud';
import type {
  Asset,
  CreateAssetRequest,
  UpdateAssetRequest,
} from '@/types/api';

export const assetsService = createCrudService<
  Asset,
  CreateAssetRequest,
  UpdateAssetRequest
>('/assets');
