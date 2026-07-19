# Phase 3 — Academic Operations (data model & module map)

Phase 3 adds attendance, timetable, examinations, marks/grades and the academic calendar,
following the Phase 1 layered architecture and RBAC. All entities are UUID-PK, timestamped,
soft-deletable, audited, and tenant-scoped. Per-institution codes/names are unique via composite
`UniqueConstraint`. Enum-like fields are `String` columns validated by Pydantic and surfaced at
`GET /operations/meta/enums`.

## New entities & relationships

```
AcademicYear 1─* Term
AcademicYear 1─* CalendarEvent
AcademicYear 1─* Section          (also Exam, TimetableSlot reference it)

Room 1─* Section (optional)
Section *─1 Program               (a class group within a program/year)
Section 0..1 class_teacher ─▶ Teacher
Student *─0..1 Section             (new nullable students.section_id)

TimetableSlot ─▶ Section, Subject, Teacher?, Room?   (weekly, conflict-checked)

AttendanceRecord ─▶ Student, Section?, Subject?(null=daily), Teacher?(marked_by)
  unique(student, attendance_date, subject)

ExamType 1─* Exam
GradeScale 1─* GradeBand          (percentage → grade/point; one default per tenant)
Exam ─▶ ExamType, AcademicYear?, Term?, Program?, GradeScale?
Exam 1─* ExamSchedule ─▶ Section, Subject, Room?   (a subject sitting)
ExamSchedule 1─* Mark ─▶ Student   unique(exam_schedule, student)
```

### Key decisions
- **Section** is the anchor for attendance/timetable/exams — a class group (e.g. "Grade 10-A")
  within a Program and Academic Year. Students carry an optional `section_id`.
- **Attendance** is a single table supporting **daily** (subject null), **subject-wise**
  (subject set), and **teacher-wise** (`marked_by_teacher_id`) records. Bulk marking upserts a
  whole section for a date; a unique constraint prevents duplicates.
- **Timetable conflicts** are validated in the service: a new/updated slot may not overlap an
  existing slot on the same weekday for the same **section, teacher, or room** → 409.
- **Grades** are computed from the exam's `GradeScale` (falling back to the tenant default) at
  marks-entry time and stored on each `Mark`; report cards aggregate them.
- **Report card** = `GET /marks/report/{exam_id}/{student_id}` returns per-subject rows, totals,
  percentage, overall grade, and pass/fail/incomplete.

## Backend layout
`app/models/*.py` (13 new tables; `students.section_id` added by migration
`*_phase_3_academic_operations.py`) · `app/schemas/*` (+ shared `schemas/operations.py`
enums/briefs) · `app/repositories/*` (timetable conflict query, attendance counts, marks joins) ·
`app/services/*` (conflict validation, bulk upserts, grade calc, report aggregation) ·
`app/api/v1/*` (CRUD + `/attendance/bulk`, `/attendance/summary`, `/marks/bulk`,
`/marks/report/...`). Permissions seeded in `app/database/seed.py`.

## Frontend layout
`src/modules/{academic-years,calendar,rooms,sections,exam-types,grade-scales,exams,exam-schedules}`
are standard CRUD slices over the shared `src/modules/academics/` helpers. Three interactive pages:
`src/modules/timetable/TimetablePage.tsx` (per-section weekly grid + conflict-aware add),
`src/modules/attendance/AttendancePage.tsx` (section+date marking sheet with bulk save), and
`src/modules/marks/MarksPage.tsx` (marks entry + report-card tabs). Routes/nav/permission codes
extended in `src/routes/*`, `src/constants/{nav,roles}.ts`, types in `src/types/api.ts`.

## Testing
- Backend: pytest integration suites — calendar (single-current year), rooms/sections + FK
  validation, **timetable conflicts** (section/teacher/room), attendance (bulk daily +
  subject-wise + summary + duplicate guard), exams/**marks grade-calc + report card**, RBAC 403.
- Frontend: Vitest + React Testing Library.
