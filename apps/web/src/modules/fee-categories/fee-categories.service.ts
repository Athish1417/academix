import { createCrudService } from '@/modules/academics/crud';
import type {
  FeeCategory,
  CreateFeeCategoryRequest,
  UpdateFeeCategoryRequest,
} from '@/types/api';

export const feeCategoriesService = createCrudService<
  FeeCategory,
  CreateFeeCategoryRequest,
  UpdateFeeCategoryRequest
>('/fee-categories');
