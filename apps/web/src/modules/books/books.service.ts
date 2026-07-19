import { createCrudService } from '@/modules/academics/crud';
import type { Book, CreateBookRequest, UpdateBookRequest } from '@/types/api';

export const booksService = createCrudService<
  Book,
  CreateBookRequest,
  UpdateBookRequest
>('/books');
