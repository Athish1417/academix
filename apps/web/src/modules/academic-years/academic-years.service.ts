import { createCrudService } from '@/modules/academics/crud';
import type {
  AcademicYear,
  CreateAcademicYearRequest,
  UpdateAcademicYearRequest,
} from '@/types/api';

export const academicYearsService = createCrudService<
  AcademicYear,
  CreateAcademicYearRequest,
  UpdateAcademicYearRequest
>('/academic-years');
