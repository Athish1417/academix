import { createCrudService } from '@/modules/academics/crud';
import type {
  AssetCategory,
  CreateAssetCategoryRequest,
  UpdateAssetCategoryRequest,
} from '@/types/api';

export const assetCategoriesService = createCrudService<
  AssetCategory,
  CreateAssetCategoryRequest,
  UpdateAssetCategoryRequest
>('/asset-categories');
