import { lazy, Suspense, type ComponentType } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { ProtectedRoute, PublicOnlyRoute } from './ProtectedRoute';
import { FullScreenLoader } from '@/components/FullScreenLoader';
import { PATHS } from './paths';
import { PERMISSIONS } from '@/constants/roles';

/** Wrap a named lazy import in a Suspense boundary. */
function lazyPage(
  loader: () => Promise<Record<string, ComponentType>>,
  name: string,
) {
  const Component = lazy(() =>
    loader().then((mod) => ({ default: mod[name] })),
  );
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <Component />
    </Suspense>
  );
}

/** A permission-gated page mounted inside the dashboard shell. */
function protectedPage(
  permission: string,
  path: string,
  loader: () => Promise<Record<string, ComponentType>>,
  name: string,
) {
  return {
    element: <ProtectedRoute permission={permission} />,
    children: [
      {
        element: <DashboardLayout />,
        children: [{ path, element: lazyPage(loader, name) }],
      },
    ],
  };
}

/** Phase 2 — Academics pages (read-permission gated). */
const academicsRoutes = [
  protectedPage(
    PERMISSIONS.studentRead,
    PATHS.students,
    () => import('@/modules/students/StudentsListPage'),
    'StudentsListPage',
  ),
  protectedPage(
    PERMISSIONS.teacherRead,
    PATHS.teachers,
    () => import('@/modules/teachers/TeachersListPage'),
    'TeachersListPage',
  ),
  protectedPage(
    PERMISSIONS.parentRead,
    PATHS.parents,
    () => import('@/modules/parents/ParentsListPage'),
    'ParentsListPage',
  ),
  protectedPage(
    PERMISSIONS.admissionRead,
    PATHS.admissions,
    () => import('@/modules/admissions/AdmissionsListPage'),
    'AdmissionsListPage',
  ),
  protectedPage(
    PERMISSIONS.departmentRead,
    PATHS.departments,
    () => import('@/modules/departments/DepartmentsListPage'),
    'DepartmentsListPage',
  ),
  protectedPage(
    PERMISSIONS.programRead,
    PATHS.programs,
    () => import('@/modules/programs/ProgramsListPage'),
    'ProgramsListPage',
  ),
  protectedPage(
    PERMISSIONS.courseRead,
    PATHS.courses,
    () => import('@/modules/courses/CoursesListPage'),
    'CoursesListPage',
  ),
  protectedPage(
    PERMISSIONS.subjectRead,
    PATHS.subjects,
    () => import('@/modules/subjects/SubjectsListPage'),
    'SubjectsListPage',
  ),
  // Phase 3 — Academic Operations
  protectedPage(
    PERMISSIONS.calendarRead,
    PATHS.academicYears,
    () => import('@/modules/academic-years/AcademicYearsListPage'),
    'AcademicYearsListPage',
  ),
  protectedPage(
    PERMISSIONS.calendarRead,
    PATHS.calendarEvents,
    () => import('@/modules/calendar/CalendarEventsListPage'),
    'CalendarEventsListPage',
  ),
  protectedPage(
    PERMISSIONS.roomRead,
    PATHS.rooms,
    () => import('@/modules/rooms/RoomsListPage'),
    'RoomsListPage',
  ),
  protectedPage(
    PERMISSIONS.sectionRead,
    PATHS.sections,
    () => import('@/modules/sections/SectionsListPage'),
    'SectionsListPage',
  ),
  protectedPage(
    PERMISSIONS.timetableRead,
    PATHS.timetable,
    () => import('@/modules/timetable/TimetablePage'),
    'TimetablePage',
  ),
  protectedPage(
    PERMISSIONS.attendanceRead,
    PATHS.attendance,
    () => import('@/modules/attendance/AttendancePage'),
    'AttendancePage',
  ),
  protectedPage(
    PERMISSIONS.examRead,
    PATHS.examTypes,
    () => import('@/modules/exam-types/ExamTypesListPage'),
    'ExamTypesListPage',
  ),
  protectedPage(
    PERMISSIONS.examRead,
    PATHS.gradeScales,
    () => import('@/modules/grade-scales/GradeScalesListPage'),
    'GradeScalesListPage',
  ),
  protectedPage(
    PERMISSIONS.examRead,
    PATHS.exams,
    () => import('@/modules/exams/ExamsListPage'),
    'ExamsListPage',
  ),
  protectedPage(
    PERMISSIONS.examRead,
    PATHS.examSchedules,
    () => import('@/modules/exam-schedules/ExamSchedulesListPage'),
    'ExamSchedulesListPage',
  ),
  protectedPage(
    PERMISSIONS.markRead,
    PATHS.marks,
    () => import('@/modules/marks/MarksPage'),
    'MarksPage',
  ),
];

export const router = createBrowserRouter([
  {
    element: <PublicOnlyRoute />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          {
            path: PATHS.login,
            element: lazyPage(
              () => import('@/modules/auth/LoginPage'),
              'LoginPage',
            ),
          },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          {
            index: true,
            element: lazyPage(
              () => import('@/modules/dashboard/DashboardPage'),
              'DashboardPage',
            ),
          },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute permission={PERMISSIONS.userRead} />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          {
            path: PATHS.users,
            element: lazyPage(
              () => import('@/modules/users/UsersListPage'),
              'UsersListPage',
            ),
          },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute permission={PERMISSIONS.roleRead} />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          {
            path: PATHS.roles,
            element: lazyPage(
              () => import('@/modules/users/RolesListPage'),
              'RolesListPage',
            ),
          },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute permission={PERMISSIONS.settingRead} />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          {
            path: PATHS.settings,
            element: lazyPage(
              () => import('@/modules/settings/SettingsPage'),
              'SettingsPage',
            ),
          },
        ],
      },
    ],
  },
  ...academicsRoutes,
  {
    path: PATHS.forbidden,
    element: lazyPage(() => import('@/pages/Forbidden'), 'Forbidden'),
  },
  {
    path: PATHS.notFound,
    element: lazyPage(() => import('@/pages/NotFound'), 'NotFound'),
  },
  { path: '*', element: <Navigate to={PATHS.notFound} replace /> },
]);
