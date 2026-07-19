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
  start_date: string;
  end_date: string;
  is_current: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CreateAcademicYearRequest {
  name: string;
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
