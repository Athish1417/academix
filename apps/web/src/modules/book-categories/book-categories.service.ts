import { createCrudService } from '@/modules/academics/crud';
import type {
  BookCategory,
  CreateBookCategoryRequest,
  UpdateBookCategoryRequest,
} from '@/types/api';

export const bookCategoriesService = createCrudService<
  BookCategory,
  CreateBookCategoryRequest,
  UpdateBookCategoryRequest
>('/book-categories');
