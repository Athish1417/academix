import { createCrudHooks } from '@/modules/academics/crud';
import { academicYearsService } from './academic-years.service';
import type {
  AcademicYear,
  CreateAcademicYearRequest,
  UpdateAcademicYearRequest,
  AcademicYearListParams,
} from '@/types/api';

export const {
  keys: academicYearKeys,
  useList: useAcademicYears,
  useOne: useAcademicYear,
  useCreate: useCreateAcademicYear,
  useUpdate: useUpdateAcademicYear,
  useDelete: useDeleteAcademicYear,
} = createCrudHooks<
  AcademicYear,
  CreateAcademicYearRequest,
  UpdateAcademicYearRequest,
  AcademicYearListParams
>('academic-years', academicYearsService);
