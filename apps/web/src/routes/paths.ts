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
  // Phase 3 — Academic Operations
  academicYears: '/academic-years',
  calendarEvents: '/calendar',
  rooms: '/rooms',
  sections: '/sections',
  timetable: '/timetable',
  attendance: '/attendance',
  examTypes: '/exam-types',
  gradeScales: '/grade-scales',
  exams: '/exams',
  examSchedules: '/exam-schedules',
  marks: '/marks',
  forbidden: '/403',
  notFound: '/404',
} as const;

export type AppPath = (typeof PATHS)[keyof typeof PATHS];
