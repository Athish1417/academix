import { createCrudHooks } from '@/modules/academics/crud';
import { studentsService } from './students.service';
import type {
  Student,
  CreateStudentRequest,
  UpdateStudentRequest,
  StudentListParams,
} from '@/types/api';

export const {
  keys: studentKeys,
  useList: useStudents,
  useOne: useStudent,
  useCreate: useCreateStudent,
  useUpdate: useUpdateStudent,
  useDelete: useDeleteStudent,
} = createCrudHooks<
  Student,
  CreateStudentRequest,
  UpdateStudentRequest,
  StudentListParams
>('students', studentsService);
