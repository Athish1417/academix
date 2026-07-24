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

/** Account lifecycle status. */
export type UserStatus = 'active' | 'inactive' | 'suspended';

/** Compact institution reference embedded on the login / `/me` response. */
export interface InstitutionRef {
  id: string;
  name: string;
  code: string | null;
  logo: string | null;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  first_name: string | null;
  last_name: string | null;
  official_email: string | null;
  personal_email: string | null;
  phone: string | null;
  employee_id: string | null;
  student_registration_number: string | null;
  gender: Gender | null;
  date_of_birth: string | null;
  address: string | null;
  avatar_url: string | null;
  profile_photo: string | null;
  status: UserStatus;
  email_verified: boolean;
  is_active: boolean;
  is_super_admin: boolean;
  /** Primary role (single); `roles` carries the full RBAC set. */
  role: RoleRef | null;
  roles: RoleRef[];
  permissions: string[];
  department_id: string | null;
  department: DepartmentBrief | null;
  institution: InstitutionRef | null;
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
  full_name?: string;
  first_name?: string | null;
  last_name?: string | null;
  password: string;
  phone?: string;
  official_email?: string | null;
  personal_email?: string | null;
  employee_id?: string | null;
  student_registration_number?: string | null;
  gender?: Gender | null;
  date_of_birth?: string | null;
  address?: string | null;
  profile_photo?: string | null;
  status?: UserStatus;
  role_ids: string[];
  department_id?: string | null;
  is_active: boolean;
}

export interface UpdateUserRequest {
  full_name?: string;
  first_name?: string | null;
  last_name?: string | null;
  phone?: string | null;
  official_email?: string | null;
  personal_email?: string | null;
  employee_id?: string | null;
  student_registration_number?: string | null;
  gender?: Gender | null;
  date_of_birth?: string | null;
  address?: string | null;
  profile_photo?: string | null;
  status?: UserStatus;
  is_active?: boolean;
  role_ids?: string[];
  department_id?: string | null;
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
  department_id?: string;
  /** List soft-deleted users only (for the restore flow). */
  deleted?: boolean;
}

/** Self-service profile edit — personal info only (mirrors backend ProfileUpdate). */
export interface ProfileUpdateRequest {
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string;
  phone?: string | null;
  personal_email?: string | null;
  gender?: Gender | null;
  date_of_birth?: string | null;
  address?: string | null;
  profile_photo?: string | null;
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
  section_id: string | null;
  section: SectionBrief | null;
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
  section_id?: string | null;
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
  /** List soft-deleted departments only (for the restore flow). */
  deleted?: boolean;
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

/* =========================================================================
 * Phase 3 — Academic Operations
 * ======================================================================= */

export type AttendanceStatus =
  | 'present'
  | 'absent'
  | 'late'
  | 'excused'
  | 'half_day';
export type ExamStatus =
  | 'draft'
  | 'scheduled'
  | 'ongoing'
  | 'completed'
  | 'published';
export type CalendarEventType =
  | 'holiday'
  | 'exam'
  | 'event'
  | 'activity'
  | 'meeting';
export type RoomType = 'classroom' | 'lab' | 'hall' | 'office';
/** 0 = Monday … 6 = Sunday */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface OperationsEnums {
  attendance_statuses: AttendanceStatus[];
  days_of_week: DayOfWeek[];
  exam_statuses: ExamStatus[];
  calendar_event_types: CalendarEventType[];
  room_types: RoomType[];
}

/* ----- Briefs ----- */
export interface AcademicYearBrief {
  id: string;
  name: string;
  is_current: boolean;
}
export interface TermBrief {
  id: string;
  name: string;
}
export interface RoomBrief {
  id: string;
  name: string;
  code: string;
}
export interface SectionBrief {
  id: string;
  name: string;
  code: string;
}
export interface ExamTypeBrief {
  id: string;
  name: string;
  code: string;
}
export interface ExamBrief {
  id: string;
  name: string;
  code: string;
}
export interface GradeScaleBrief {
  id: string;
  name: string;
  code: string;
}

/* ----- Academic Year ----- */
export interface AcademicYear {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  start_date: string;
  end_date: string;
  is_current: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateAcademicYearRequest {
  name: string;
  code?: string | null;
  description?: string | null;
  start_date: string;
  end_date: string;
  is_current: boolean;
}
export type UpdateAcademicYearRequest = Partial<CreateAcademicYearRequest> & {
  is_active?: boolean;
};

/* ----- Term ----- */
export interface Term {
  id: string;
  name: string;
  academic_year_id: string;
  academic_year: AcademicYearBrief | null;
  start_date: string | null;
  end_date: string | null;
  term_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateTermRequest {
  name: string;
  academic_year_id: string;
  start_date?: string | null;
  end_date?: string | null;
  term_order: number;
}
export type UpdateTermRequest = Partial<CreateTermRequest> & {
  is_active?: boolean;
};

/* ----- Calendar Event ----- */
export interface CalendarEvent {
  id: string;
  title: string;
  description: string | null;
  event_type: CalendarEventType;
  start_date: string;
  end_date: string | null;
  is_holiday: boolean;
  academic_year_id: string | null;
  academic_year: AcademicYearBrief | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateCalendarEventRequest {
  title: string;
  description?: string | null;
  event_type: CalendarEventType;
  start_date: string;
  end_date?: string | null;
  is_holiday: boolean;
  academic_year_id?: string | null;
}
export type UpdateCalendarEventRequest = Partial<CreateCalendarEventRequest> & {
  is_active?: boolean;
};

/* ----- Room ----- */
export interface Room {
  id: string;
  name: string;
  code: string;
  building: string | null;
  capacity: number | null;
  room_type: RoomType;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateRoomRequest {
  name: string;
  code: string;
  building?: string | null;
  capacity?: number | null;
  room_type: RoomType;
}
export type UpdateRoomRequest = Partial<CreateRoomRequest> & {
  is_active?: boolean;
};

/* ----- Section ----- */
export interface Section {
  id: string;
  name: string;
  code: string;
  capacity: number | null;
  program_id: string;
  program: ProgramBrief | null;
  academic_year_id: string | null;
  academic_year: AcademicYearBrief | null;
  class_teacher_id: string | null;
  class_teacher: TeacherBrief | null;
  room_id: string | null;
  room: RoomBrief | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateSectionRequest {
  name: string;
  code: string;
  capacity?: number | null;
  program_id: string;
  academic_year_id?: string | null;
  class_teacher_id?: string | null;
  room_id?: string | null;
}
export type UpdateSectionRequest = Partial<CreateSectionRequest> & {
  is_active?: boolean;
};

/* ----- Timetable ----- */
export interface TimetableSlot {
  id: string;
  section_id: string;
  section: SectionBrief | null;
  subject_id: string;
  subject: SubjectBrief | null;
  teacher_id: string | null;
  teacher: TeacherBrief | null;
  room_id: string | null;
  room: RoomBrief | null;
  academic_year_id: string | null;
  day_of_week: DayOfWeek;
  start_time: string;
  end_time: string;
  label: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateTimetableSlotRequest {
  section_id: string;
  subject_id: string;
  teacher_id?: string | null;
  room_id?: string | null;
  academic_year_id?: string | null;
  day_of_week: DayOfWeek;
  start_time: string;
  end_time: string;
  label?: string | null;
}
export type UpdateTimetableSlotRequest =
  Partial<CreateTimetableSlotRequest> & { is_active?: boolean };

/* ----- Attendance ----- */
export interface AttendanceRecord {
  id: string;
  student_id: string;
  student: StudentBrief | null;
  section_id: string | null;
  section: SectionBrief | null;
  subject_id: string | null;
  subject: SubjectBrief | null;
  marked_by_teacher_id: string | null;
  attendance_date: string;
  status: AttendanceStatus;
  remarks: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface AttendanceEntry {
  student_id: string;
  status: AttendanceStatus;
  remarks?: string | null;
}
export interface AttendanceBulkMarkRequest {
  section_id: string;
  attendance_date: string;
  subject_id?: string | null;
  marked_by_teacher_id?: string | null;
  entries: AttendanceEntry[];
}
export interface AttendanceSummary {
  total: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  half_day: number;
}

/* ----- Exam Type / Grade Scale / Exam / Schedule / Mark ----- */
export interface ExamType {
  id: string;
  name: string;
  code: string;
  description: string | null;
  weightage: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateExamTypeRequest {
  name: string;
  code: string;
  description?: string | null;
  weightage?: number | null;
}
export type UpdateExamTypeRequest = Partial<CreateExamTypeRequest> & {
  is_active?: boolean;
};

export interface GradeBand {
  id?: string;
  grade: string;
  min_percent: number;
  max_percent: number;
  grade_point?: number | null;
  description?: string | null;
}
export interface GradeScale {
  id: string;
  name: string;
  code: string;
  description: string | null;
  is_default: boolean;
  bands: GradeBand[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateGradeScaleRequest {
  name: string;
  code: string;
  description?: string | null;
  is_default: boolean;
  bands: GradeBand[];
}
export type UpdateGradeScaleRequest = Partial<CreateGradeScaleRequest> & {
  is_active?: boolean;
};

export interface Exam {
  id: string;
  name: string;
  code: string;
  description: string | null;
  exam_type_id: string;
  exam_type: ExamTypeBrief | null;
  academic_year_id: string | null;
  academic_year: AcademicYearBrief | null;
  term_id: string | null;
  term: TermBrief | null;
  program_id: string | null;
  program: ProgramBrief | null;
  grade_scale_id: string | null;
  grade_scale: GradeScaleBrief | null;
  start_date: string | null;
  end_date: string | null;
  status: ExamStatus;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateExamRequest {
  name: string;
  code: string;
  description?: string | null;
  exam_type_id: string;
  academic_year_id?: string | null;
  term_id?: string | null;
  program_id?: string | null;
  grade_scale_id?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  status: ExamStatus;
}
export type UpdateExamRequest = Partial<CreateExamRequest> & {
  is_active?: boolean;
};

export interface ExamSchedule {
  id: string;
  exam_id: string;
  exam: ExamBrief | null;
  section_id: string;
  section: SectionBrief | null;
  subject_id: string;
  subject: SubjectBrief | null;
  room_id: string | null;
  room: RoomBrief | null;
  exam_date: string | null;
  start_time: string | null;
  end_time: string | null;
  max_marks: number;
  pass_marks: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateExamScheduleRequest {
  exam_id: string;
  section_id: string;
  subject_id: string;
  room_id?: string | null;
  exam_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  max_marks: number;
  pass_marks: number;
}
export type UpdateExamScheduleRequest = Omit<
  Partial<CreateExamScheduleRequest>,
  'exam_id'
> & { is_active?: boolean };

export interface Mark {
  id: string;
  exam_schedule_id: string;
  student_id: string;
  student: StudentBrief | null;
  marks_obtained: number | null;
  is_absent: boolean;
  grade: string | null;
  grade_point: number | null;
  remarks: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface MarkEntry {
  student_id: string;
  marks_obtained?: number | null;
  is_absent: boolean;
  remarks?: string | null;
}
export interface MarksBulkEntryRequest {
  exam_schedule_id: string;
  entries: MarkEntry[];
}

export interface ReportSubjectRow {
  subject_id: string;
  subject_name: string;
  max_marks: number;
  pass_marks: number;
  marks_obtained: number | null;
  is_absent: boolean;
  grade: string | null;
  grade_point: number | null;
  passed: boolean;
}
export interface ReportCard {
  exam_id: string;
  exam_name: string;
  student: StudentBrief;
  subjects: ReportSubjectRow[];
  total_max: number;
  total_obtained: number;
  percentage: number;
  overall_grade: string | null;
  result: string;
}

/* ----- Phase 3 list params ----- */
export interface AcademicYearListParams extends ListParams {
  is_active?: boolean;
  /** List soft-deleted academic years only (for the restore flow). */
  deleted?: boolean;
}
export interface TermListParams extends ListParams {
  academic_year_id?: string;
  is_active?: boolean;
}
export interface CalendarEventListParams extends ListParams {
  event_type?: CalendarEventType;
  is_holiday?: boolean;
  academic_year_id?: string;
  is_active?: boolean;
}
export interface RoomListParams extends ListParams {
  room_type?: RoomType;
  is_active?: boolean;
}
export interface SectionListParams extends ListParams {
  program_id?: string;
  academic_year_id?: string;
  is_active?: boolean;
}
export interface TimetableListParams extends ListParams {
  section_id?: string;
  teacher_id?: string;
  room_id?: string;
  day_of_week?: DayOfWeek;
}
export interface AttendanceListParams extends ListParams {
  section_id?: string;
  student_id?: string;
  subject_id?: string;
  attendance_date?: string;
  status?: AttendanceStatus;
}
export interface ExamTypeListParams extends ListParams {
  is_active?: boolean;
}
export interface GradeScaleListParams extends ListParams {
  is_active?: boolean;
}
export interface ExamListParams extends ListParams {
  status?: ExamStatus;
  exam_type_id?: string;
  academic_year_id?: string;
  program_id?: string;
  is_active?: boolean;
}
export interface ExamScheduleListParams extends ListParams {
  exam_id?: string;
  section_id?: string;
  subject_id?: string;
  is_active?: boolean;
}
export interface MarkListParams extends ListParams {
  exam_schedule_id?: string;
  student_id?: string;
}

/* =========================================================================
 * Phase 4 — Administration & Finance
 * ======================================================================= */

/* ----- Finance enums ----- */
export type FeeCategoryType =
  | 'tuition'
  | 'hostel'
  | 'transport'
  | 'exam'
  | 'other';
export type ConcessionType = 'percentage' | 'fixed';
export type FeeAssignmentStatus =
  | 'pending'
  | 'partial'
  | 'paid'
  | 'overdue'
  | 'cancelled';
export type InstallmentStatus = 'unpaid' | 'partial' | 'paid' | 'overdue';
export type PaymentMethod = 'cash' | 'card' | 'bank' | 'online' | 'cheque';
export type PaymentStatus = 'completed' | 'pending' | 'refunded';
export type FeeSourceModule = 'academic' | 'hostel' | 'transport';

/* ----- Library enums ----- */
export type BookCopyStatus =
  | 'available'
  | 'issued'
  | 'reserved'
  | 'lost'
  | 'damaged';
export type BookIssueStatus = 'issued' | 'returned' | 'overdue';
export type ReservationStatus =
  | 'pending'
  | 'fulfilled'
  | 'cancelled'
  | 'expired';

/* ----- Facilities (hostel + transport) enums ----- */
export type HostelGender = 'boys' | 'girls' | 'co_ed';
export type BedStatus = 'available' | 'occupied';
export type HostelAllocationStatus = 'active' | 'vacated';
export type VehicleStatus = 'active' | 'maintenance' | 'inactive';
export type DriverStatus = 'active' | 'inactive';
export type TransportAssignmentStatus = 'active' | 'cancelled';

/* ----- Inventory & assets enums ----- */
export type AssetStatus =
  | 'available'
  | 'issued'
  | 'damaged'
  | 'maintenance'
  | 'disposed';
export type AssetAllocationStatus = 'issued' | 'returned';
export type MaintenanceStatus = 'scheduled' | 'in_progress' | 'completed';

/* ----- Enum-collection responses (/…/meta/enums) ----- */
export interface FinanceEnums {
  fee_category_types: FeeCategoryType[];
  concession_types: ConcessionType[];
  fee_assignment_statuses: FeeAssignmentStatus[];
  installment_statuses: InstallmentStatus[];
  payment_methods: PaymentMethod[];
  payment_statuses: PaymentStatus[];
}
export interface LibraryEnums {
  book_copy_statuses: BookCopyStatus[];
  book_issue_statuses: BookIssueStatus[];
  reservation_statuses: ReservationStatus[];
}
export interface FacilitiesEnums {
  hostel_genders: HostelGender[];
  bed_statuses: BedStatus[];
  hostel_allocation_statuses: HostelAllocationStatus[];
  vehicle_statuses: VehicleStatus[];
  driver_statuses: DriverStatus[];
  transport_assignment_statuses: TransportAssignmentStatus[];
}
export interface InventoryEnums {
  asset_statuses: AssetStatus[];
  asset_allocation_statuses: AssetAllocationStatus[];
  maintenance_statuses: MaintenanceStatus[];
}

/* ----- Brief embedded references (Phase 4) ----- */
export interface FeeCategoryBrief {
  id: string;
  name: string;
  code: string;
}
export interface FeeStructureBrief {
  id: string;
  name: string;
  code: string;
}
export interface ConcessionBrief {
  id: string;
  name: string;
  code: string;
  concession_type: ConcessionType;
  value: number;
}
export interface BookCategoryBrief {
  id: string;
  name: string;
  code: string;
}
export interface AuthorBrief {
  id: string;
  name: string;
}
export interface PublisherBrief {
  id: string;
  name: string;
}
export interface BookBrief {
  id: string;
  title: string;
  isbn: string | null;
}
export interface BookCopyBrief {
  id: string;
  accession_number: string;
  status: BookCopyStatus;
}
export interface HostelBuildingBrief {
  id: string;
  name: string;
  code: string;
}
export interface HostelFloorBrief {
  id: string;
  name: string;
  floor_number: number;
  hostel_building_id: string;
}
export interface HostelRoomBrief {
  id: string;
  room_number: string;
}
export interface HostelBedBrief {
  id: string;
  bed_number: string;
  status: BedStatus;
}
export interface VehicleBrief {
  id: string;
  registration_number: string;
}
export interface DriverBrief {
  id: string;
  name: string;
}
export interface RouteBrief {
  id: string;
  name: string;
  code: string;
}
export interface RouteStopBrief {
  id: string;
  name: string;
  sequence: number;
}
export interface AssetCategoryBrief {
  id: string;
  name: string;
  code: string;
}
export interface VendorBrief {
  id: string;
  name: string;
  code: string;
}
export interface AssetBrief {
  id: string;
  name: string;
  asset_tag: string;
  status: AssetStatus;
}

/* =========================================================================
 * Finance domain
 * ======================================================================= */

/* ----- Fee Category ----- */
export interface FeeCategory {
  id: string;
  name: string;
  code: string;
  description: string | null;
  category_type: FeeCategoryType;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateFeeCategoryRequest {
  name: string;
  code: string;
  description?: string | null;
  category_type?: FeeCategoryType;
}
export type UpdateFeeCategoryRequest = Partial<CreateFeeCategoryRequest> & {
  is_active?: boolean;
};

/* ----- Fee Structure ----- */
export interface FeeStructureItem {
  id: string;
  fee_category_id: string;
  fee_category: FeeCategoryBrief | null;
  label: string | null;
  amount: number;
}
export interface FeeStructureItemInput {
  fee_category_id: string;
  amount: number;
  label?: string | null;
}
export interface FeeStructure {
  id: string;
  name: string;
  code: string;
  description: string | null;
  program_id: string | null;
  program: ProgramBrief | null;
  academic_year_id: string | null;
  academic_year: AcademicYearBrief | null;
  fine_per_day: number;
  items: FeeStructureItem[];
  total: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateFeeStructureRequest {
  name: string;
  code: string;
  description?: string | null;
  program_id?: string | null;
  academic_year_id?: string | null;
  fine_per_day?: number;
  items?: FeeStructureItemInput[];
}
export type UpdateFeeStructureRequest = Partial<CreateFeeStructureRequest> & {
  is_active?: boolean;
};

/* ----- Concession ----- */
export interface Concession {
  id: string;
  name: string;
  code: string;
  description: string | null;
  concession_type: ConcessionType;
  value: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateConcessionRequest {
  name: string;
  code: string;
  description?: string | null;
  concession_type?: ConcessionType;
  value?: number;
}
export type UpdateConcessionRequest = Partial<CreateConcessionRequest> & {
  is_active?: boolean;
};

/* ----- Fee Installment ----- */
export interface FeeInstallment {
  id: string;
  student_fee_assignment_id: string;
  label: string | null;
  due_date: string | null;
  amount: number;
  status: InstallmentStatus;
  created_at: string;
  updated_at: string;
}
export interface FeeInstallmentInput {
  label?: string | null;
  due_date?: string | null;
  amount: number;
}

/* ----- Student Fee Assignment ----- */
export interface StudentFeeAssignment {
  id: string;
  student_id: string;
  student: StudentBrief | null;
  fee_structure_id: string | null;
  fee_structure: FeeStructureBrief | null;
  academic_year_id: string | null;
  concession_id: string | null;
  concession: ConcessionBrief | null;
  total_amount: number;
  concession_amount: number;
  net_amount: number;
  status: FeeAssignmentStatus;
  source_module: FeeSourceModule;
  source_ref_id: string | null;
  notes: string | null;
  amount_paid: number;
  balance: number;
  fine: number;
  installments: FeeInstallment[];
  created_at: string;
  updated_at: string;
}
export interface CreateStudentFeeAssignmentRequest {
  student_id: string;
  fee_structure_id?: string | null;
  academic_year_id?: string | null;
  concession_id?: string | null;
  total_amount?: number | null;
  installments?: FeeInstallmentInput[] | null;
}
export interface UpdateStudentFeeAssignmentRequest {
  status?: FeeAssignmentStatus;
  concession_id?: string | null;
  notes?: string | null;
}

/* ----- Fee Payment ----- */
export interface FeePayment {
  id: string;
  student_fee_assignment_id: string;
  installment_id: string | null;
  amount: number;
  payment_date: string | null;
  method: PaymentMethod;
  reference: string | null;
  receipt_number: string;
  status: PaymentStatus;
  notes: string | null;
  student: StudentBrief | null;
  created_at: string;
  updated_at: string;
}
export interface FeePaymentCreateRequest {
  student_fee_assignment_id: string;
  installment_id?: string | null;
  amount: number;
  payment_date?: string | null;
  method?: PaymentMethod;
  reference?: string | null;
  notes?: string | null;
}
export interface Receipt {
  receipt_number: string;
  payment_date: string | null;
  amount: number;
  method: PaymentMethod;
  student_name: string;
  student_admission_number: string;
  assignment_net: number;
  assignment_paid: number;
  assignment_balance: number;
  notes: string | null;
}

/* =========================================================================
 * Library domain
 * ======================================================================= */

/* ----- Book Category ----- */
export interface BookCategory {
  id: string;
  name: string;
  code: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateBookCategoryRequest {
  name: string;
  code: string;
  description?: string | null;
}
export type UpdateBookCategoryRequest = Partial<CreateBookCategoryRequest> & {
  is_active?: boolean;
};

/* ----- Author ----- */
export interface Author {
  id: string;
  name: string;
  bio: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateAuthorRequest {
  name: string;
  bio?: string | null;
}
export type UpdateAuthorRequest = Partial<CreateAuthorRequest> & {
  is_active?: boolean;
};

/* ----- Publisher ----- */
export interface Publisher {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreatePublisherRequest {
  name: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
}
export type UpdatePublisherRequest = Partial<CreatePublisherRequest> & {
  is_active?: boolean;
};

/* ----- Book ----- */
export interface Book {
  id: string;
  title: string;
  isbn: string | null;
  edition: string | null;
  description: string | null;
  book_category_id: string | null;
  book_category: BookCategoryBrief | null;
  publisher_id: string | null;
  publisher: PublisherBrief | null;
  authors: AuthorBrief[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateBookRequest {
  title: string;
  isbn?: string | null;
  edition?: string | null;
  description?: string | null;
  book_category_id?: string | null;
  publisher_id?: string | null;
  author_ids?: string[];
}
export type UpdateBookRequest = Partial<CreateBookRequest> & {
  is_active?: boolean;
};

/* ----- Book Copy ----- */
export interface BookCopy {
  id: string;
  book_id: string;
  book: BookBrief | null;
  accession_number: string;
  status: BookCopyStatus;
  shelf: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateBookCopyRequest {
  book_id: string;
  accession_number: string;
  status?: BookCopyStatus;
  shelf?: string | null;
}
export type UpdateBookCopyRequest = Partial<CreateBookCopyRequest> & {
  is_active?: boolean;
};

/* ----- Book Issue (circulation) ----- */
export interface BookIssue {
  id: string;
  book_copy_id: string;
  book_copy: BookCopyBrief | null;
  student_id: string;
  student: StudentBrief | null;
  issue_date: string | null;
  due_date: string | null;
  return_date: string | null;
  status: BookIssueStatus;
  fine_amount: number;
  fine_per_day: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface BookIssueCreateRequest {
  book_id?: string | null;
  book_copy_id?: string | null;
  student_id: string;
  due_date: string;
  fine_per_day?: number;
}
export interface BookReturnRequest {
  return_date?: string | null;
}

/* ----- Book Reservation ----- */
export interface BookReservation {
  id: string;
  book_id: string;
  book: BookBrief | null;
  student_id: string;
  student: StudentBrief | null;
  reserved_date: string | null;
  status: ReservationStatus;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateBookReservationRequest {
  book_id: string;
  student_id: string;
  reserved_date?: string | null;
  status?: ReservationStatus;
}
export type UpdateBookReservationRequest =
  Partial<CreateBookReservationRequest> & { is_active?: boolean };

/* ----- Library dashboard DTO ----- */
export interface LibraryDashboard {
  total_books: number;
  total_copies: number;
  available: number;
  issued: number;
  overdue: number;
  reservations: number;
}

/* =========================================================================
 * Facilities — Hostel domain
 * ======================================================================= */

/* ----- Hostel Building ----- */
export interface HostelBuilding {
  id: string;
  name: string;
  code: string;
  gender: HostelGender;
  warden_id: string | null;
  warden: TeacherBrief | null;
  monthly_fee: number;
  created_at: string;
  updated_at: string;
}
export interface CreateHostelBuildingRequest {
  name: string;
  code: string;
  gender?: HostelGender;
  warden_id?: string | null;
  monthly_fee?: number;
}
export type UpdateHostelBuildingRequest =
  Partial<CreateHostelBuildingRequest>;

/* ----- Hostel Floor ----- */
export interface HostelFloor {
  id: string;
  hostel_building_id: string;
  hostel_building: HostelBuildingBrief | null;
  name: string;
  floor_number: number;
  created_at: string;
  updated_at: string;
}
export interface CreateHostelFloorRequest {
  hostel_building_id: string;
  name: string;
  floor_number?: number;
}
export type UpdateHostelFloorRequest = Partial<CreateHostelFloorRequest>;

/* ----- Hostel Room ----- */
export interface HostelRoom {
  id: string;
  hostel_floor_id: string;
  hostel_floor: HostelFloorBrief | null;
  room_number: string;
  capacity: number | null;
  room_type: string | null;
  status: string;
  available_beds: number;
  created_at: string;
  updated_at: string;
}
export interface CreateHostelRoomRequest {
  hostel_floor_id: string;
  room_number: string;
  capacity?: number | null;
  room_type?: string | null;
  status?: string;
}
export type UpdateHostelRoomRequest = Partial<CreateHostelRoomRequest>;

/* ----- Hostel Bed ----- */
export interface HostelBed {
  id: string;
  hostel_room_id: string;
  hostel_room: HostelRoomBrief | null;
  bed_number: string;
  status: BedStatus;
  created_at: string;
  updated_at: string;
}
export interface CreateHostelBedRequest {
  hostel_room_id: string;
  bed_number: string;
  status?: BedStatus;
}
export type UpdateHostelBedRequest = Partial<CreateHostelBedRequest>;

/* ----- Hostel Allocation (action-based) ----- */
export interface HostelAllocation {
  id: string;
  student_id: string;
  student: StudentBrief | null;
  hostel_bed_id: string | null;
  hostel_bed: HostelBedBrief | null;
  allocated_date: string | null;
  vacated_date: string | null;
  status: HostelAllocationStatus;
  fee_amount: number;
  created_at: string;
  updated_at: string;
}
export interface HostelAllocationCreateRequest {
  student_id: string;
  hostel_bed_id: string;
  allocated_date?: string | null;
  fee_amount?: number | null;
}
export interface HostelVacateRequest {
  vacated_date?: string | null;
}

/* =========================================================================
 * Facilities — Transport domain
 * ======================================================================= */

/* ----- Vehicle ----- */
export interface Vehicle {
  id: string;
  registration_number: string;
  model: string | null;
  capacity: number | null;
  vehicle_type: string | null;
  status: VehicleStatus;
  driver_id: string | null;
  driver: DriverBrief | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateVehicleRequest {
  registration_number: string;
  model?: string | null;
  capacity?: number | null;
  vehicle_type?: string | null;
  status?: VehicleStatus;
  driver_id?: string | null;
}
export type UpdateVehicleRequest = Partial<CreateVehicleRequest> & {
  is_active?: boolean;
};

/* ----- Driver ----- */
export interface Driver {
  id: string;
  name: string;
  license_number: string;
  phone: string | null;
  status: DriverStatus;
  address: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateDriverRequest {
  name: string;
  license_number: string;
  phone?: string | null;
  status?: DriverStatus;
  address?: string | null;
}
export type UpdateDriverRequest = Partial<CreateDriverRequest> & {
  is_active?: boolean;
};

/* ----- Route ----- */
export interface Route {
  id: string;
  name: string;
  code: string;
  description: string | null;
  fare: number;
  vehicle_id: string | null;
  vehicle: VehicleBrief | null;
  stops: RouteStopBrief[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateRouteRequest {
  name: string;
  code: string;
  description?: string | null;
  fare?: number;
  vehicle_id?: string | null;
}
export type UpdateRouteRequest = Partial<CreateRouteRequest> & {
  is_active?: boolean;
};

/* ----- Route Stop ----- */
export interface RouteStop {
  id: string;
  route_id: string;
  name: string;
  sequence: number;
  pickup_time: string | null;
  fare: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateRouteStopRequest {
  route_id: string;
  name: string;
  sequence?: number;
  pickup_time?: string | null;
  fare?: number | null;
}
export type UpdateRouteStopRequest = Omit<
  Partial<CreateRouteStopRequest>,
  'route_id'
> & { is_active?: boolean };

/* ----- Transport Assignment (action-based) ----- */
export interface TransportAssignment {
  id: string;
  student_id: string;
  student: StudentBrief | null;
  route_id: string;
  route: RouteBrief | null;
  route_stop_id: string | null;
  route_stop: RouteStopBrief | null;
  start_date: string | null;
  end_date: string | null;
  status: TransportAssignmentStatus;
  fee_amount: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface TransportAssignCreateRequest {
  student_id: string;
  route_id: string;
  route_stop_id?: string | null;
  start_date?: string | null;
  fee_amount?: number | null;
}
export interface TransportCancelRequest {
  end_date?: string | null;
}

/* =========================================================================
 * Inventory & Assets domain
 * ======================================================================= */

/* ----- Asset Category ----- */
export interface AssetCategory {
  id: string;
  name: string;
  code: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateAssetCategoryRequest {
  name: string;
  code: string;
  description?: string | null;
}
export type UpdateAssetCategoryRequest = Partial<CreateAssetCategoryRequest> & {
  is_active?: boolean;
};

/* ----- Vendor ----- */
export interface Vendor {
  id: string;
  name: string;
  code: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateVendorRequest {
  name: string;
  code: string;
  contact_person?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
}
export type UpdateVendorRequest = Partial<CreateVendorRequest> & {
  is_active?: boolean;
};

/* ----- Asset ----- */
export interface Asset {
  id: string;
  name: string;
  asset_tag: string;
  description: string | null;
  asset_category_id: string | null;
  asset_category: AssetCategoryBrief | null;
  vendor_id: string | null;
  vendor: VendorBrief | null;
  purchase_date: string | null;
  cost: number | null;
  quantity: number;
  status: AssetStatus;
  location: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateAssetRequest {
  name: string;
  asset_tag: string;
  description?: string | null;
  asset_category_id?: string | null;
  vendor_id?: string | null;
  purchase_date?: string | null;
  cost?: number | null;
  quantity?: number;
  status?: AssetStatus;
  location?: string | null;
}
export type UpdateAssetRequest = Partial<CreateAssetRequest> & {
  is_active?: boolean;
};

/* ----- Purchase Record ----- */
export interface PurchaseRecord {
  id: string;
  vendor_id: string | null;
  vendor: VendorBrief | null;
  asset_id: string | null;
  asset: AssetBrief | null;
  purchase_date: string | null;
  amount: number;
  invoice_number: string | null;
  quantity: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreatePurchaseRecordRequest {
  vendor_id?: string | null;
  asset_id?: string | null;
  purchase_date?: string | null;
  amount?: number;
  invoice_number?: string | null;
  quantity?: number;
}
export type UpdatePurchaseRecordRequest =
  Partial<CreatePurchaseRecordRequest>;

/* ----- Asset Allocation (action-based) ----- */
export interface AssetAllocation {
  id: string;
  asset_id: string;
  asset: AssetBrief | null;
  allocated_to_type: string | null;
  allocated_to_name: string | null;
  allocated_date: string | null;
  returned_date: string | null;
  status: AssetAllocationStatus;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface AssetAllocationCreateRequest {
  asset_id: string;
  allocated_to_type?: string | null;
  allocated_to_name?: string | null;
  allocated_date?: string | null;
}
export interface AssetReturnRequest {
  returned_date?: string | null;
}

/* ----- Asset Maintenance ----- */
export interface AssetMaintenance {
  id: string;
  asset_id: string;
  asset: AssetBrief | null;
  maintenance_date: string | null;
  description: string | null;
  cost: number | null;
  status: MaintenanceStatus;
  performed_by: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateAssetMaintenanceRequest {
  asset_id: string;
  maintenance_date?: string | null;
  description?: string | null;
  cost?: number | null;
  status?: MaintenanceStatus;
  performed_by?: string | null;
}
export type UpdateAssetMaintenanceRequest = Omit<
  Partial<CreateAssetMaintenanceRequest>,
  'asset_id'
>;

/* ----- Inventory dashboard DTO ----- */
export interface InventoryDashboard {
  total_assets: number;
  available: number;
  issued: number;
  damaged: number;
  maintenance: number;
  disposed: number;
  total_value: number;
}

/* ----- Phase 4 list params ----- */
export interface FeeCategoryListParams extends ListParams {
  is_active?: boolean;
}
export interface FeeStructureListParams extends ListParams {
  program_id?: string;
  academic_year_id?: string;
  is_active?: boolean;
}
export interface ConcessionListParams extends ListParams {
  is_active?: boolean;
}
export interface StudentFeeAssignmentListParams extends ListParams {
  student_id?: string;
  status?: FeeAssignmentStatus;
  source_module?: FeeSourceModule;
}
export interface FeePaymentListParams extends ListParams {
  assignment_id?: string;
}
export interface BookCategoryListParams extends ListParams {
  is_active?: boolean;
}
export interface AuthorListParams extends ListParams {
  is_active?: boolean;
}
export interface PublisherListParams extends ListParams {
  is_active?: boolean;
}
export interface BookListParams extends ListParams {
  book_category_id?: string;
  publisher_id?: string;
  is_active?: boolean;
}
export interface BookCopyListParams extends ListParams {
  book_id?: string;
  status?: BookCopyStatus;
  is_active?: boolean;
}
export interface BookIssueListParams extends ListParams {
  student_id?: string;
  status?: BookIssueStatus;
}
export interface BookReservationListParams extends ListParams {
  book_id?: string;
  student_id?: string;
  status?: ReservationStatus;
  is_active?: boolean;
}
export interface HostelBuildingListParams extends ListParams {
  gender?: HostelGender;
}
export interface HostelFloorListParams extends ListParams {
  hostel_building_id?: string;
}
export interface HostelRoomListParams extends ListParams {
  hostel_floor_id?: string;
  status?: string;
}
export interface HostelBedListParams extends ListParams {
  hostel_room_id?: string;
  status?: BedStatus;
}
export interface HostelAllocationListParams extends ListParams {
  student_id?: string;
  hostel_bed_id?: string;
  status?: HostelAllocationStatus;
}
export interface VehicleListParams extends ListParams {
  status?: VehicleStatus;
  driver_id?: string;
  is_active?: boolean;
}
export interface DriverListParams extends ListParams {
  status?: DriverStatus;
  is_active?: boolean;
}
export interface RouteListParams extends ListParams {
  vehicle_id?: string;
  is_active?: boolean;
}
export interface RouteStopListParams extends ListParams {
  route_id?: string;
  is_active?: boolean;
}
export interface TransportAssignmentListParams extends ListParams {
  student_id?: string;
  route_id?: string;
  status?: TransportAssignmentStatus;
}
export interface AssetCategoryListParams extends ListParams {
  is_active?: boolean;
}
export interface VendorListParams extends ListParams {
  is_active?: boolean;
}
export interface AssetListParams extends ListParams {
  asset_category_id?: string;
  vendor_id?: string;
  status?: AssetStatus;
  is_active?: boolean;
}
export interface PurchaseRecordListParams extends ListParams {
  vendor_id?: string;
  asset_id?: string;
}
export interface AssetAllocationListParams extends ListParams {
  asset_id?: string;
  status?: AssetAllocationStatus;
}
export interface AssetMaintenanceListParams extends ListParams {
  asset_id?: string;
  status?: MaintenanceStatus;
}
