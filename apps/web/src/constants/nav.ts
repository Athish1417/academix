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
  Wallet,
  ClipboardList,
  Layers,
  Library,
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
      { label: 'Attendance', to: '/attendance', icon: CalendarCheck, comingSoon: true },
      { label: 'Fees', to: '/fees', icon: Wallet, comingSoon: true },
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
