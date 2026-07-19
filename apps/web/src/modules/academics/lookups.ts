/** Lightweight option/enum lookups used to populate academics form selects. */
import { useQuery } from '@tanstack/react-query';
import { getOne, getPage } from '@/services/api';
import type {
  AcademicsEnums,
  AcademicYear,
  Department,
  Exam,
  ExamType,
  GradeScale,
  OperationsEnums,
  Parent,
  Program,
  Room,
  Section,
  Student,
  Subject,
  Teacher,
} from '@/types/api';

const LOOKUP_STALE = 60_000;

function lookupList<T>(resource: string) {
  return () =>
    getPage<T>(resource, {
      params: { page: 1, page_size: 100, sort: 'name' },
    }).then((p) => p.items);
}

export function useAcademicsEnums() {
  return useQuery({
    queryKey: ['academics', 'enums'],
    queryFn: () => getOne<AcademicsEnums>('/academics/meta/enums'),
    staleTime: 5 * 60_000,
  });
}

export function useDepartmentOptions() {
  return useQuery({
    queryKey: ['lookup', 'departments'],
    queryFn: lookupList<Department>('/departments'),
    staleTime: LOOKUP_STALE,
  });
}

export function useProgramOptions() {
  return useQuery({
    queryKey: ['lookup', 'programs'],
    queryFn: lookupList<Program>('/programs'),
    staleTime: LOOKUP_STALE,
  });
}

export function useSubjectOptions() {
  return useQuery({
    queryKey: ['lookup', 'subjects'],
    queryFn: lookupList<Subject>('/subjects'),
    staleTime: LOOKUP_STALE,
  });
}

export function useTeacherOptions() {
  return useQuery({
    queryKey: ['lookup', 'teachers'],
    queryFn: () =>
      getPage<Teacher>('/teachers', {
        params: { page: 1, page_size: 100, sort: 'first_name' },
      }).then((p) => p.items),
    staleTime: LOOKUP_STALE,
  });
}

export function useParentOptions() {
  return useQuery({
    queryKey: ['lookup', 'parents'],
    queryFn: () =>
      getPage<Parent>('/parents', {
        params: { page: 1, page_size: 100, sort: 'first_name' },
      }).then((p) => p.items),
    staleTime: LOOKUP_STALE,
  });
}

export function useStudentOptions() {
  return useQuery({
    queryKey: ['lookup', 'students'],
    queryFn: () =>
      getPage<Student>('/students', {
        params: { page: 1, page_size: 100, sort: 'first_name' },
      }).then((p) => p.items),
    staleTime: LOOKUP_STALE,
  });
}

/* ----- Phase 3 lookups ----- */
export function useOperationsEnums() {
  return useQuery({
    queryKey: ['operations', 'enums'],
    queryFn: () => getOne<OperationsEnums>('/operations/meta/enums'),
    staleTime: 5 * 60_000,
  });
}

export function useAcademicYearOptions() {
  return useQuery({
    queryKey: ['lookup', 'academic-years'],
    queryFn: () =>
      getPage<AcademicYear>('/academic-years', {
        params: { page: 1, page_size: 100, sort: '-start_date' },
      }).then((p) => p.items),
    staleTime: LOOKUP_STALE,
  });
}

export function useSectionOptions() {
  return useQuery({
    queryKey: ['lookup', 'sections'],
    queryFn: lookupList<Section>('/sections'),
    staleTime: LOOKUP_STALE,
  });
}

export function useRoomOptions() {
  return useQuery({
    queryKey: ['lookup', 'rooms'],
    queryFn: lookupList<Room>('/rooms'),
    staleTime: LOOKUP_STALE,
  });
}

export function useExamOptions() {
  return useQuery({
    queryKey: ['lookup', 'exams'],
    queryFn: lookupList<Exam>('/exams'),
    staleTime: LOOKUP_STALE,
  });
}

export function useExamTypeOptions() {
  return useQuery({
    queryKey: ['lookup', 'exam-types'],
    queryFn: lookupList<ExamType>('/exam-types'),
    staleTime: LOOKUP_STALE,
  });
}

export function useGradeScaleOptions() {
  return useQuery({
    queryKey: ['lookup', 'grade-scales'],
    queryFn: lookupList<GradeScale>('/grade-scales'),
    staleTime: LOOKUP_STALE,
  });
}
