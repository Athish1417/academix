import { createCrudHooks } from '@/modules/academics/crud';
import { bookCopiesService } from './book-copies.service';
import type {
  BookCopy,
  CreateBookCopyRequest,
  UpdateBookCopyRequest,
  BookCopyListParams,
} from '@/types/api';

export const {
  keys: bookCopyKeys,
  useList: useBookCopies,
  useOne: useBookCopy,
  useCreate: useCreateBookCopy,
  useUpdate: useUpdateBookCopy,
  useDelete: useDeleteBookCopy,
} = createCrudHooks<
  BookCopy,
  CreateBookCopyRequest,
  UpdateBookCopyRequest,
  BookCopyListParams
>('book-copies', bookCopiesService);
