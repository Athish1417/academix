import { createCrudHooks } from '@/modules/academics/crud';
import { parentsService } from './parents.service';
import type {
  Parent,
  CreateParentRequest,
  UpdateParentRequest,
  ParentListParams,
} from '@/types/api';

export const {
  keys: parentKeys,
  useList: useParents,
  useOne: useParent,
  useCreate: useCreateParent,
  useUpdate: useUpdateParent,
  useDelete: useDeleteParent,
} = createCrudHooks<
  Parent,
  CreateParentRequest,
  UpdateParentRequest,
  ParentListParams
>('parents', parentsService);
