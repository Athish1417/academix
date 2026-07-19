import { createCrudHooks } from '@/modules/academics/crud';
import { assetCategoriesService } from './asset-categories.service';
import type {
  AssetCategory,
  CreateAssetCategoryRequest,
  UpdateAssetCategoryRequest,
  AssetCategoryListParams,
} from '@/types/api';

export const {
  keys: assetCategoryKeys,
  useList: useAssetCategories,
  useOne: useAssetCategory,
  useCreate: useCreateAssetCategory,
  useUpdate: useUpdateAssetCategory,
  useDelete: useDeleteAssetCategory,
} = createCrudHooks<
  AssetCategory,
  CreateAssetCategoryRequest,
  UpdateAssetCategoryRequest,
  AssetCategoryListParams
>('asset-categories', assetCategoriesService);
