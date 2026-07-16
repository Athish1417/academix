import { createCrudHooks } from '@/modules/academics/crud';
import { subjectsService } from './subjects.service';
import type {
  Subject,
  CreateSubjectRequest,
  UpdateSubjectRequest,
  SubjectListParams,
} from '@/types/api';

export const {
  keys: subjectKeys,
  useList: useSubjects,
  useOne: useSubject,
  useCreate: useCreateSubject,
  useUpdate: useUpdateSubject,
  useDelete: useDeleteSubject,
} = createCrudHooks<
  Subject,
  CreateSubjectRequest,
  UpdateSubjectRequest,
  SubjectListParams
>('subjects', subjectsService);
