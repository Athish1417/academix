import { createCrudHooks } from '@/modules/academics/crud';
import { bookCategoriesService } from './book-categories.service';
import type {
  BookCategory,
  CreateBookCategoryRequest,
  UpdateBookCategoryRequest,
  BookCategoryListParams,
} from '@/types/api';

export const {
  keys: bookCategoryKeys,
  useList: useBookCategories,
  useOne: useBookCategory,
  useCreate: useCreateBookCategory,
  useUpdate: useUpdateBookCategory,
  useDelete: useDeleteBookCategory,
} = createCrudHooks<
  BookCategory,
  CreateBookCategoryRequest,
  UpdateBookCategoryRequest,
  BookCategoryListParams
>('book-categories', bookCategoriesService);
