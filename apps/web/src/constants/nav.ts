import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  Settings,
  GraduationCap,
  CalendarCheck,
  BookOpen,
  Building2,
  UserSquare2,
  ClipboardList,
  Layers,
  Library,
  Boxes,
  DoorOpen,
  CalendarClock,
  CalendarDays,
  FileText,
  Award,
  ListChecks,
} from 'lucide-react';
import { PATHS } from '@/routes/paths';
import { PERMISSIONS } from './roles';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  /** Required permission code; undefined = always visible when authenticated. */
  permission?: string;
  /** Phase 2+ features shown but not yet actionable. */
  comingSoon?: boolean;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Overview',
    items: [
      {
        label: 'Dashboard',
        to: PATHS.dashboard,
        icon: LayoutDashboard,
        permission: PERMISSIONS.dashboardRead,
      },
    ],
  },
  {
    title: 'People',
    items: [
      {
        label: 'Students',
        to: PATHS.students,
        icon: GraduationCap,
        permission: PERMISSIONS.studentRead,
      },
      {
        label: 'Teachers',
        to: PATHS.teachers,
        icon: UserSquare2,
        permission: PERMISSIONS.teacherRead,
      },
      {
        label: 'Parents',
        to: PATHS.parents,
        icon: Users,
        permission: PERMISSIONS.parentRead,
      },
      {
        label: 'Admissions',
        to: PATHS.admissions,
        icon: ClipboardList,
        permission: PERMISSIONS.admissionRead,
      },
    ],
  },
  {
    title: 'Academics',
    items: [
      {
        label: 'Departments',
        to: PATHS.departments,
        icon: Building2,
        permission: PERMISSIONS.departmentRead,
      },
      {
        label: 'Programs',
        to: PATHS.programs,
        icon: Layers,
        permission: PERMISSIONS.programRead,
      },
      {
        label: 'Subjects',
        to: PATHS.subjects,
        icon: Library,
        permission: PERMISSIONS.subjectRead,
      },
      {
        label: 'Courses',
        to: PATHS.courses,
        icon: BookOpen,
        permission: PERMISSIONS.courseRead,
      },
      {
        label: 'Sections',
        to: PATHS.sections,
        icon: Boxes,
        permission: PERMISSIONS.sectionRead,
      },
    ],
  },
  {
    title: 'Operations',
    items: [
      {
        label: 'Timetable',
        to: PATHS.timetable,
        icon: CalendarClock,
        permission: PERMISSIONS.timetableRead,
      },
      {
        label: 'Attendance',
        to: PATHS.attendance,
        icon: CalendarCheck,
        permission: PERMISSIONS.attendanceRead,
      },
      {
        label: 'Academic Calendar',
        to: PATHS.calendarEvents,
        icon: CalendarDays,
        permission: PERMISSIONS.calendarRead,
      },
      {
        label: 'Academic Years',
        to: PATHS.academicYears,
        icon: CalendarDays,
        permission: PERMISSIONS.calendarRead,
      },
      {
        label: 'Rooms',
        to: PATHS.rooms,
        icon: DoorOpen,
        permission: PERMISSIONS.roomRead,
      },
    ],
  },
  {
    title: 'Examinations',
    items: [
      {
        label: 'Exams',
        to: PATHS.exams,
        icon: FileText,
        permission: PERMISSIONS.examRead,
      },
      {
        label: 'Exam Schedules',
        to: PATHS.examSchedules,
        icon: CalendarClock,
        permission: PERMISSIONS.examRead,
      },
      {
        label: 'Exam Types',
        to: PATHS.examTypes,
        icon: Library,
        permission: PERMISSIONS.examRead,
      },
      {
        label: 'Grade Scales',
        to: PATHS.gradeScales,
        icon: Award,
        permission: PERMISSIONS.examRead,
      },
      {
        label: 'Marks & Reports',
        to: PATHS.marks,
        icon: ListChecks,
        permission: PERMISSIONS.markRead,
      },
    ],
  },
  {
    title: 'Administration',
    items: [
      {
        label: 'Users',
        to: PATHS.users,
        icon: Users,
        permission: PERMISSIONS.userRead,
      },
      {
        label: 'Roles',
        to: PATHS.roles,
        icon: ShieldCheck,
        permission: PERMISSIONS.roleRead,
      },
      {
        label: 'Settings',
        to: PATHS.settings,
        icon: Settings,
        permission: PERMISSIONS.settingRead,
      },
    ],
  },
];
