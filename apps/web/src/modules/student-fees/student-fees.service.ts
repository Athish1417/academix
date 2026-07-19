import { createCrudService } from '@/modules/academics/crud';
import type {
  StudentFeeAssignment,
  CreateStudentFeeAssignmentRequest,
  UpdateStudentFeeAssignmentRequest,
} from '@/types/api';

export const studentFeesService = createCrudService<
  StudentFeeAssignment,
  CreateStudentFeeAssignmentRequest,
  UpdateStudentFeeAssignmentRequest
>('/student-fee-assignments');
