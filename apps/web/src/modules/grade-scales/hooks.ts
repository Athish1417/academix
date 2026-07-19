import { createCrudHooks } from '@/modules/academics/crud';
import { gradeScalesService } from './grade-scales.service';
import type {
  GradeScale,
  CreateGradeScaleRequest,
  UpdateGradeScaleRequest,
  GradeScaleListParams,
} from '@/types/api';

export const {
  keys: gradeScaleKeys,
  useList: useGradeScales,
  useOne: useGradeScale,
  useCreate: useCreateGradeScale,
  useUpdate: useUpdateGradeScale,
  useDelete: useDeleteGradeScale,
} = createCrudHooks<
  GradeScale,
  CreateGradeScaleRequest,
  UpdateGradeScaleRequest,
  GradeScaleListParams
>('grade-scales', gradeScalesService);
