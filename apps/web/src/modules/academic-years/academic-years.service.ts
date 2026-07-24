import { createCrudService } from '@/modules/academics/crud';
import { postOne } from '@/services/api';
import type {
  AcademicYear,
  CreateAcademicYearRequest,
  UpdateAcademicYearRequest,
} from '@/types/api';

const base = createCrudService<
  AcademicYear,
  CreateAcademicYearRequest,
  UpdateAcademicYearRequest
>('/academic-years');

export const academicYearsService = {
  ...base,
  activate: (id: string) =>
    postOne<AcademicYear>(`/academic-years/${id}/activate`),
  deactivate: (id: string) =>
    postOne<AcademicYear>(`/academic-years/${id}/deactivate`),
  restore: (id: string) => postOne<AcademicYear>(`/academic-years/${id}/restore`),
  setCurrent: (id: string) =>
    postOne<AcademicYear>(`/academic-years/${id}/set-current`),
};
