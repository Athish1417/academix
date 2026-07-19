/** Lightweight option/enum lookups used to populate academics form selects. */
import { useQuery } from '@tanstack/react-query';
import { getOne, getPage } from '@/services/api';
import type {
  AcademicsEnums,
  AcademicYear,
  Asset,
  AssetCategory,
  Author,
  Book,
  BookCategory,
  Concession,
  Department,
  Driver,
  Exam,
  ExamType,
  FacilitiesEnums,
  FeeCategory,
  FeeStructure,
  FinanceEnums,
  GradeScale,
  HostelBuilding,
  HostelRoom,
  InventoryEnums,
  LibraryEnums,
  OperationsEnums,
  Parent,
  Program,
  Publisher,
  Room,
  Route,
  Section,
  Student,
  Subject,
  Teacher,
  Vehicle,
  Vendor,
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

/* ----- Phase 4 lookups ----- */
export function useFinanceEnums() {
  return useQuery({
    queryKey: ['finance', 'enums'],
    queryFn: () => getOne<FinanceEnums>('/finance/meta/enums'),
    staleTime: 5 * 60_000,
  });
}

export function useLibraryEnums() {
  return useQuery({
    queryKey: ['library', 'enums'],
    queryFn: () => getOne<LibraryEnums>('/library/meta/enums'),
    staleTime: 5 * 60_000,
  });
}

export function useFacilitiesEnums() {
  return useQuery({
    queryKey: ['facilities', 'enums'],
    queryFn: () => getOne<FacilitiesEnums>('/facilities/meta/enums'),
    staleTime: 5 * 60_000,
  });
}

export function useInventoryEnums() {
  return useQuery({
    queryKey: ['inventory', 'enums'],
    queryFn: () => getOne<InventoryEnums>('/inventory/meta/enums'),
    staleTime: 5 * 60_000,
  });
}

export function useFeeCategoryOptions() {
  return useQuery({
    queryKey: ['lookup', 'fee-categories'],
    queryFn: lookupList<FeeCategory>('/fee-categories'),
    staleTime: LOOKUP_STALE,
  });
}

export function useFeeStructureOptions() {
  return useQuery({
    queryKey: ['lookup', 'fee-structures'],
    queryFn: lookupList<FeeStructure>('/fee-structures'),
    staleTime: LOOKUP_STALE,
  });
}

export function useConcessionOptions() {
  return useQuery({
    queryKey: ['lookup', 'concessions'],
    queryFn: lookupList<Concession>('/concessions'),
    staleTime: LOOKUP_STALE,
  });
}

export function useBookCategoryOptions() {
  return useQuery({
    queryKey: ['lookup', 'book-categories'],
    queryFn: lookupList<BookCategory>('/book-categories'),
    staleTime: LOOKUP_STALE,
  });
}

export function useAuthorOptions() {
  return useQuery({
    queryKey: ['lookup', 'authors'],
    queryFn: lookupList<Author>('/authors'),
    staleTime: LOOKUP_STALE,
  });
}

export function usePublisherOptions() {
  return useQuery({
    queryKey: ['lookup', 'publishers'],
    queryFn: lookupList<Publisher>('/publishers'),
    staleTime: LOOKUP_STALE,
  });
}

export function useBookOptions() {
  return useQuery({
    queryKey: ['lookup', 'books'],
    queryFn: () =>
      getPage<Book>('/books', {
        params: { page: 1, page_size: 100, sort: 'title' },
      }).then((p) => p.items),
    staleTime: LOOKUP_STALE,
  });
}

export function useHostelBuildingOptions() {
  return useQuery({
    queryKey: ['lookup', 'hostel-buildings'],
    queryFn: lookupList<HostelBuilding>('/hostel-buildings'),
    staleTime: LOOKUP_STALE,
  });
}

export function useHostelRoomOptions() {
  return useQuery({
    queryKey: ['lookup', 'hostel-rooms'],
    queryFn: () =>
      getPage<HostelRoom>('/hostel-rooms', {
        params: { page: 1, page_size: 100, sort: 'room_number' },
      }).then((p) => p.items),
    staleTime: LOOKUP_STALE,
  });
}

export function useVehicleOptions() {
  return useQuery({
    queryKey: ['lookup', 'vehicles'],
    queryFn: () =>
      getPage<Vehicle>('/vehicles', {
        params: { page: 1, page_size: 100, sort: 'registration_number' },
      }).then((p) => p.items),
    staleTime: LOOKUP_STALE,
  });
}

export function useDriverOptions() {
  return useQuery({
    queryKey: ['lookup', 'drivers'],
    queryFn: lookupList<Driver>('/drivers'),
    staleTime: LOOKUP_STALE,
  });
}

export function useRouteOptions() {
  return useQuery({
    queryKey: ['lookup', 'routes'],
    queryFn: lookupList<Route>('/routes'),
    staleTime: LOOKUP_STALE,
  });
}

export function useAssetCategoryOptions() {
  return useQuery({
    queryKey: ['lookup', 'asset-categories'],
    queryFn: lookupList<AssetCategory>('/asset-categories'),
    staleTime: LOOKUP_STALE,
  });
}

export function useVendorOptions() {
  return useQuery({
    queryKey: ['lookup', 'vendors'],
    queryFn: lookupList<Vendor>('/vendors'),
    staleTime: LOOKUP_STALE,
  });
}

export function useAssetOptions() {
  return useQuery({
    queryKey: ['lookup', 'assets'],
    queryFn: lookupList<Asset>('/assets'),
    staleTime: LOOKUP_STALE,
  });
}
