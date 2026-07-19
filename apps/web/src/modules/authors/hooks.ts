import { createCrudHooks } from '@/modules/academics/crud';
import { authorsService } from './authors.service';
import type {
  Author,
  CreateAuthorRequest,
  UpdateAuthorRequest,
  AuthorListParams,
} from '@/types/api';

export const {
  keys: authorKeys,
  useList: useAuthors,
  useOne: useAuthor,
  useCreate: useCreateAuthor,
  useUpdate: useUpdateAuthor,
  useDelete: useDeleteAuthor,
} = createCrudHooks<
  Author,
  CreateAuthorRequest,
  UpdateAuthorRequest,
  AuthorListParams
>('authors', authorsService);
