import { createCrudHooks } from '@/modules/academics/crud';
import { assetsService } from './assets.service';
import type {
  Asset,
  CreateAssetRequest,
  UpdateAssetRequest,
  AssetListParams,
} from '@/types/api';

export const {
  keys: assetKeys,
  useList: useAssets,
  useOne: useAsset,
  useCreate: useCreateAsset,
  useUpdate: useUpdateAsset,
  useDelete: useDeleteAsset,
} = createCrudHooks<
  Asset,
  CreateAssetRequest,
  UpdateAssetRequest,
  AssetListParams
>('assets', assetsService);
