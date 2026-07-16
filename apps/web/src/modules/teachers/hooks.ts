import { createCrudHooks } from '@/modules/academics/crud';
import { teachersService } from './teachers.service';
import type {
  Teacher,
  CreateTeacherRequest,
  UpdateTeacherRequest,
  TeacherListParams,
} from '@/types/api';

export const {
  keys: teacherKeys,
  useList: useTeachers,
  useOne: useTeacher,
  useCreate: useCreateTeacher,
  useUpdate: useUpdateTeacher,
  useDelete: useDeleteTeacher,
} = createCrudHooks<
  Teacher,
  CreateTeacherRequest,
  UpdateTeacherRequest,
  TeacherListParams
>('teachers', teachersService);
