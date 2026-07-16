/**
 * API types — mirror docs/API_CONTRACT.md exactly.
 */

/** Single-resource success envelope. */
export interface ApiResponse<T> {
  data: T;
}

/** Collection pagination metadata. */
export interface PageMeta {
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
}

/** Paginated collection envelope. */
export interface PaginatedResponse<T> {
  data: T[];
  meta: PageMeta;
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'INTERNAL';

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: ApiErrorDetail[];
    request_id?: string;
  };
}

/** Compact role reference embedded on a User. */
export interface RoleRef {
  id: string;
  name: string;
  label: string;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  is_active: boolean;
  is_super_admin: boolean;
  roles: RoleRef[];
  permissions: string[];
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Role {
  id: string;
  name: string;
  label: string;
  description: string | null;
  is_system: boolean;
  user_count: number;
  permissions: string[];
  created_at: string;
  updated_at: string;
}

export interface Permission {
  id: string;
  code: string;
  resource: string;
  action: string;
  label: string;
}

/* ----- Auth payloads ----- */

export interface LoginRequest {
  email: string;
  password: string;
}

export interface TokenBundle {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

/* ----- User mutations ----- */

export interface CreateUserRequest {
  email: string;
  full_name: string;
  password: string;
  phone?: string;
  role_ids: string[];
  is_active: boolean;
}

export interface UpdateUserRequest {
  full_name?: string;
  phone?: string | null;
  is_active?: boolean;
  role_ids?: string[];
}

export interface ResetPasswordRequest {
  new_password: string;
}

/* ----- Role mutations ----- */

export interface CreateRoleRequest {
  name: string;
  label: string;
  description?: string;
  permission_ids: string[];
}

export interface UpdateRoleRequest {
  label?: string;
  description?: string;
  permission_ids?: string[];
}

/* ----- List query params ----- */

export interface ListParams {
  page?: number;
  page_size?: number;
  sort?: string;
  search?: string;
}

export interface UserListParams extends ListParams {
  role?: string;
  is_active?: boolean;
}

/* =========================================================================
 * Phase 2 — Academics
 * ======================================================================= */

/* ----- Enums (string unions mirroring the backend) ----- */
export type Gender = 'male' | 'female' | 'other';
export type ProgramLevel =
  | 'primary'
  | 'secondary'
  | 'senior_secondary'
  | 'undergraduate'
  | 'postgraduate';
export type TeacherStatus = 'active' | 'on_leave' | 'inactive';
export type EnrollmentStatus =
  | 'enrolled'
  | 'graduated'
  | 'withdrawn'
  | 'suspended';
export type AdmissionStatus =
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'enrolled'
  | 'cancelled';

/* ----- Brief embedded references ----- */
export interface DepartmentBrief {
  id: string;
  name: string;
  code: string;
}
export interface ProgramBrief {
  id: string;
  name: string;
  code: string;
}
export interface SubjectBrief {
  id: string;
  name: string;
  code: string;
}
export interface TeacherBrief {
  id: string;
  employee_code: string;
  full_name: string;
}
export interface StudentBrief {
  id: string;
  admission_number: string;
  full_name: string;
}
export interface ParentBrief {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
}

/* ----- Department ----- */
export interface Department {
  id: string;
  name: string;
  code: string;
  description: string | null;
  head_teacher_id: string | null;
  head_teacher: TeacherBrief | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateDepartmentRequest {
  name: string;
  code: string;
  description?: string;
  head_teacher_id?: string | null;
}
export interface UpdateDepartmentRequest {
  name?: string;
  code?: string;
  description?: string | null;
  head_teacher_id?: string | null;
  is_active?: boolean;
}

/* ----- Program ----- */
export interface Program {
  id: string;
  name: string;
  code: string;
  description: string | null;
  level: ProgramLevel;
  duration_years: number | null;
  department_id: string | null;
  department: DepartmentBrief | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateProgramRequest {
  name: string;
  code: string;
  description?: string;
  level: ProgramLevel;
  duration_years?: number | null;
  department_id?: string | null;
}
export type UpdateProgramRequest = Partial<CreateProgramRequest> & {
  is_active?: boolean;
};

/* ----- Subject ----- */
export interface Subject {
  id: string;
  name: string;
  code: string;
  description: string | null;
  credit_hours: number | null;
  department_id: string | null;
  department: DepartmentBrief | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateSubjectRequest {
  name: string;
  code: string;
  description?: string;
  credit_hours?: number | null;
  department_id?: string | null;
}
export type UpdateSubjectRequest = Partial<CreateSubjectRequest> & {
  is_active?: boolean;
};

/* ----- Course ----- */
export interface Course {
  id: string;
  name: string;
  code: string;
  description: string | null;
  credits: number | null;
  program_id: string;
  program: ProgramBrief | null;
  subject_id: string;
  subject: SubjectBrief | null;
  teachers: TeacherBrief[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateCourseRequest {
  name: string;
  code: string;
  description?: string;
  credits?: number | null;
  program_id: string;
  subject_id: string;
  teacher_ids: string[];
}
export type UpdateCourseRequest = Partial<CreateCourseRequest> & {
  is_active?: boolean;
};

/* ----- Teacher ----- */
export interface Teacher {
  id: string;
  user_id: string | null;
  employee_code: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  gender: Gender | null;
  date_of_birth: string | null;
  date_of_joining: string | null;
  qualification: string | null;
  designation: string | null;
  status: TeacherStatus;
  address: string | null;
  department_id: string | null;
  department: DepartmentBrief | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateTeacherRequest {
  employee_code: string;
  first_name: string;
  last_name: string;
  email?: string | null;
  phone?: string | null;
  gender?: Gender | null;
  date_of_birth?: string | null;
  date_of_joining?: string | null;
  qualification?: string | null;
  designation?: string | null;
  status: TeacherStatus;
  address?: string | null;
  department_id?: string | null;
}
export type UpdateTeacherRequest = Partial<CreateTeacherRequest> & {
  is_active?: boolean;
};

/* ----- Parent ----- */
export interface Parent {
  id: string;
  user_id: string | null;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  occupation: string | null;
  address: string | null;
  students: StudentBrief[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateParentRequest {
  first_name: string;
  last_name: string;
  email?: string | null;
  phone?: string | null;
  occupation?: string | null;
  address?: string | null;
  student_ids: string[];
}
export type UpdateParentRequest = Partial<CreateParentRequest> & {
  is_active?: boolean;
};

/* ----- Student ----- */
export interface Student {
  id: string;
  user_id: string | null;
  admission_number: string;
  roll_number: string | null;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  gender: Gender | null;
  date_of_birth: string | null;
  blood_group: string | null;
  address: string | null;
  admission_date: string | null;
  enrollment_status: EnrollmentStatus;
  program_id: string | null;
  program: ProgramBrief | null;
  parents: ParentBrief[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateStudentRequest {
  admission_number: string;
  roll_number?: string | null;
  first_name: string;
  last_name: string;
  email?: string | null;
  phone?: string | null;
  gender?: Gender | null;
  date_of_birth?: string | null;
  blood_group?: string | null;
  address?: string | null;
  admission_date?: string | null;
  enrollment_status: EnrollmentStatus;
  program_id?: string | null;
  parent_ids: string[];
}
export type UpdateStudentRequest = Partial<CreateStudentRequest> & {
  is_active?: boolean;
};

/* ----- Admission ----- */
export interface Admission {
  id: string;
  application_number: string;
  first_name: string;
  last_name: string;
  applicant_name: string;
  email: string | null;
  phone: string | null;
  gender: Gender | null;
  date_of_birth: string | null;
  parent_name: string | null;
  parent_phone: string | null;
  status: AdmissionStatus;
  applied_date: string | null;
  decision_date: string | null;
  decision_notes: string | null;
  program_id: string | null;
  program: ProgramBrief | null;
  student_id: string | null;
  student: StudentBrief | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateAdmissionRequest {
  application_number: string;
  first_name: string;
  last_name: string;
  email?: string | null;
  phone?: string | null;
  gender?: Gender | null;
  date_of_birth?: string | null;
  parent_name?: string | null;
  parent_phone?: string | null;
  applied_date?: string | null;
  program_id?: string | null;
}
export type UpdateAdmissionRequest = Partial<CreateAdmissionRequest>;
export interface AdmissionDecisionRequest {
  notes?: string;
}
export interface AdmissionEnrollRequest {
  admission_number: string;
  roll_number?: string | null;
  program_id?: string | null;
  admission_date?: string | null;
  create_parent: boolean;
}

/* ----- Academics list params ----- */
export interface DepartmentListParams extends ListParams {
  is_active?: boolean;
}
export interface ProgramListParams extends ListParams {
  level?: ProgramLevel;
  department_id?: string;
  is_active?: boolean;
}
export interface SubjectListParams extends ListParams {
  department_id?: string;
  is_active?: boolean;
}
export interface CourseListParams extends ListParams {
  program_id?: string;
  subject_id?: string;
  is_active?: boolean;
}
export interface TeacherListParams extends ListParams {
  department_id?: string;
  status?: TeacherStatus;
  is_active?: boolean;
}
export interface ParentListParams extends ListParams {
  is_active?: boolean;
}
export interface StudentListParams extends ListParams {
  program_id?: string;
  enrollment_status?: EnrollmentStatus;
  is_active?: boolean;
}
export interface AdmissionListParams extends ListParams {
  status?: AdmissionStatus;
  program_id?: string;
}

export interface AcademicsEnums {
  genders: Gender[];
  program_levels: ProgramLevel[];
  teacher_statuses: TeacherStatus[];
  enrollment_statuses: EnrollmentStatus[];
  parent_relationships: string[];
  admission_statuses: AdmissionStatus[];
}
