import { createCrudService } from '@/modules/academics/crud';
import type {
  GradeScale,
  CreateGradeScaleRequest,
  UpdateGradeScaleRequest,
} from '@/types/api';

export const gradeScalesService = createCrudService<
  GradeScale,
  CreateGradeScaleRequest,
  UpdateGradeScaleRequest
>('/grade-scales');
