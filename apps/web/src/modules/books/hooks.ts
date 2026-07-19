import { createCrudHooks } from '@/modules/academics/crud';
import { booksService } from './books.service';
import type {
  Book,
  CreateBookRequest,
  UpdateBookRequest,
  BookListParams,
} from '@/types/api';

export const {
  keys: bookKeys,
  useList: useBooks,
  useOne: useBook,
  useCreate: useCreateBook,
  useUpdate: useUpdateBook,
  useDelete: useDeleteBook,
} = createCrudHooks<Book, CreateBookRequest, UpdateBookRequest, BookListParams>(
  'books',
  booksService,
);
