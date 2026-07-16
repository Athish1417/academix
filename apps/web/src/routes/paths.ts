/** Central route path constants. */
export const PATHS = {
  login: '/login',
  dashboard: '/',
  users: '/users',
  roles: '/roles',
  settings: '/settings',
  // Phase 2 — Academics
  students: '/students',
  teachers: '/teachers',
  parents: '/parents',
  admissions: '/admissions',
  departments: '/departments',
  programs: '/programs',
  courses: '/courses',
  subjects: '/subjects',
  forbidden: '/403',
  notFound: '/404',
} as const;

export type AppPath = (typeof PATHS)[keyof typeof PATHS];
