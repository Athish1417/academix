import { createCrudHooks } from '@/modules/academics/crud';
import { feeCategoriesService } from './fee-categories.service';
import type {
  FeeCategory,
  CreateFeeCategoryRequest,
  UpdateFeeCategoryRequest,
  FeeCategoryListParams,
} from '@/types/api';

export const {
  keys: feeCategoryKeys,
  useList: useFeeCategories,
  useOne: useFeeCategory,
  useCreate: useCreateFeeCategory,
  useUpdate: useUpdateFeeCategory,
  useDelete: useDeleteFeeCategory,
} = createCrudHooks<
  FeeCategory,
  CreateFeeCategoryRequest,
  UpdateFeeCategoryRequest,
  FeeCategoryListParams
>('fee-categories', feeCategoriesService);
