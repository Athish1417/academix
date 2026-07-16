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
      { label: 'Students', to: '/students', icon: GraduationCap, comingSoon: true },
      { label: 'Teachers', to: '/teachers', icon: UserSquare2, comingSoon: true },
      { label: 'Parents', to: '/parents', icon: Users, comingSoon: true },
    ],
  },
  {
    title: 'Academics',
    items: [
      { label: 'Courses', to: '/courses', icon: BookOpen, comingSoon: true },
      { label: 'Attendance', to: '/attendance', icon: CalendarCheck, comingSoon: true },
      { label: 'Departments', to: '/departments', icon: Building2, comingSoon: true },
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
