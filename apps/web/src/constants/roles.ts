/**
 * Static reference data for the 14 seeded system roles (docs/RBAC.md).
 * Used for tasteful labels/among UI accents; the source of truth is the API.
 */

export interface RoleMeta {
  name: string;
  label: string;
  accent: 'indigo' | 'blue' | 'green' | 'purple' | 'orange' | 'slate';
}

export const SYSTEM_ROLES: RoleMeta[] = [
  { name: 'super_admin', label: 'Super Admin', accent: 'indigo' },
  { name: 'principal', label: 'Principal', accent: 'purple' },
  { name: 'vice_principal', label: 'Vice Principal', accent: 'purple' },
  { name: 'admin', label: 'Admin', accent: 'indigo' },
  { name: 'teacher', label: 'Teacher', accent: 'blue' },
  { name: 'student', label: 'Student', accent: 'green' },
  { name: 'parent', label: 'Parent', accent: 'green' },
  { name: 'accountant', label: 'Accountant', accent: 'orange' },
  { name: 'receptionist', label: 'Receptionist', accent: 'blue' },
  { name: 'hr', label: 'HR', accent: 'orange' },
  { name: 'librarian', label: 'Librarian', accent: 'slate' },
  { name: 'transport_manager', label: 'Transport Manager', accent: 'slate' },
  { name: 'hostel_warden', label: 'Hostel Warden', accent: 'slate' },
  { name: 'guest', label: 'Guest', accent: 'slate' },
];

/** Permission codes referenced by the UI (docs/RBAC.md Phase 1 catalog). */
export const PERMISSIONS = {
  dashboardRead: 'dashboard:read',
  userRead: 'user:read',
  userCreate: 'user:create',
  userUpdate: 'user:update',
  userDelete: 'user:delete',
  roleRead: 'role:read',
  roleCreate: 'role:create',
  roleUpdate: 'role:update',
  roleDelete: 'role:delete',
  settingRead: 'setting:read',
  settingUpdate: 'setting:update',
  auditRead: 'audit:read',

  // Phase 2 — Academics
  studentRead: 'student:read',
  studentCreate: 'student:create',
  studentUpdate: 'student:update',
  studentDelete: 'student:delete',
  teacherRead: 'teacher:read',
  teacherCreate: 'teacher:create',
  teacherUpdate: 'teacher:update',
  teacherDelete: 'teacher:delete',
  parentRead: 'parent:read',
  parentCreate: 'parent:create',
  parentUpdate: 'parent:update',
  parentDelete: 'parent:delete',
  admissionRead: 'admission:read',
  admissionCreate: 'admission:create',
  admissionUpdate: 'admission:update',
  admissionDelete: 'admission:delete',
  departmentRead: 'department:read',
  departmentCreate: 'department:create',
  departmentUpdate: 'department:update',
  departmentDelete: 'department:delete',
  programRead: 'program:read',
  programCreate: 'program:create',
  programUpdate: 'program:update',
  programDelete: 'program:delete',
  courseRead: 'course:read',
  courseCreate: 'course:create',
  courseUpdate: 'course:update',
  courseDelete: 'course:delete',
  subjectRead: 'subject:read',
  subjectCreate: 'subject:create',
  subjectUpdate: 'subject:update',
  subjectDelete: 'subject:delete',
} as const;

/** Human labels for permission resources shown in the role editor. */
export const RESOURCE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  user: 'Users',
  role: 'Roles & Access',
  setting: 'Settings',
  audit: 'Audit Log',
  student: 'Students',
  teacher: 'Teachers',
  parent: 'Parents',
  admission: 'Admissions',
  department: 'Departments',
  program: 'Programs',
  course: 'Courses',
  subject: 'Subjects',
  attendance: 'Attendance',
};

export function resourceLabel(resource: string): string {
  return (
    RESOURCE_LABELS[resource] ??
    resource.charAt(0).toUpperCase() + resource.slice(1)
  );
}
