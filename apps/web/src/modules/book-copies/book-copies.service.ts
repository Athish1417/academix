import { createCrudService } from '@/modules/academics/crud';
import type {
  BookCopy,
  CreateBookCopyRequest,
  UpdateBookCopyRequest,
} from '@/types/api';

export const bookCopiesService = createCrudService<
  BookCopy,
  CreateBookCopyRequest,
  UpdateBookCopyRequest
>('/book-copies');
