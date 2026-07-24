import { useMutation, useQueryClient } from '@tanstack/react-query';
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

/** Activate / deactivate an academic year. */
export function useSetAcademicYearActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      active
        ? academicYearsService.activate(id)
        : academicYearsService.deactivate(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: academicYearKeys.all }),
  });
}

/** Restore a soft-deleted academic year. */
export function useRestoreAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => academicYearsService.restore(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: academicYearKeys.all }),
  });
}

/** Mark an academic year as the institution's current one. */
export function useSetCurrentAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => academicYearsService.setCurrent(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: academicYearKeys.all }),
  });
}
