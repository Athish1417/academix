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
  Wallet,
  CreditCard,
  Percent,
  Tags,
  BookCopy,
  PenLine,
  Building,
  ArrowLeftRight,
  Gauge,
  DoorClosed,
  BedDouble,
  UserCheck,
  Bus,
  Route as RouteIcon,
  MapPin,
  Package,
  Truck,
  Wrench,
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
    title: 'Finance',
    items: [
      { label: 'Fee Categories', to: PATHS.feeCategories, icon: Tags, permission: PERMISSIONS.feeCategoryRead },
      { label: 'Fee Structures', to: PATHS.feeStructures, icon: FileText, permission: PERMISSIONS.feeStructureRead },
      { label: 'Concessions', to: PATHS.concessions, icon: Percent, permission: PERMISSIONS.concessionRead },
      { label: 'Student Fees', to: PATHS.studentFees, icon: Wallet, permission: PERMISSIONS.feeAssignmentRead },
      { label: 'Payments', to: PATHS.payments, icon: CreditCard, permission: PERMISSIONS.paymentRead },
    ],
  },
  {
    title: 'Library',
    items: [
      { label: 'Books', to: PATHS.books, icon: BookOpen, permission: PERMISSIONS.bookRead },
      { label: 'Book Copies', to: PATHS.bookCopies, icon: BookCopy, permission: PERMISSIONS.bookRead },
      { label: 'Circulation', to: PATHS.circulation, icon: ArrowLeftRight, permission: PERMISSIONS.bookIssueRead },
      { label: 'Authors', to: PATHS.authors, icon: PenLine, permission: PERMISSIONS.authorRead },
      { label: 'Publishers', to: PATHS.publishers, icon: Building, permission: PERMISSIONS.publisherRead },
      { label: 'Book Categories', to: PATHS.bookCategories, icon: Tags, permission: PERMISSIONS.bookCategoryRead },
      { label: 'Library Dashboard', to: PATHS.libraryDashboard, icon: Gauge, permission: PERMISSIONS.bookIssueRead },
    ],
  },
  {
    title: 'Hostel',
    items: [
      { label: 'Buildings', to: PATHS.hostelBuildings, icon: Building2, permission: PERMISSIONS.hostelBuildingRead },
      { label: 'Floors', to: PATHS.hostelFloors, icon: Layers, permission: PERMISSIONS.hostelBuildingRead },
      { label: 'Rooms', to: PATHS.hostelRooms, icon: DoorClosed, permission: PERMISSIONS.hostelRoomRead },
      { label: 'Beds', to: PATHS.hostelBeds, icon: BedDouble, permission: PERMISSIONS.hostelRoomRead },
      { label: 'Allocations', to: PATHS.hostelAllocations, icon: UserCheck, permission: PERMISSIONS.hostelAllocationRead },
    ],
  },
  {
    title: 'Transport',
    items: [
      { label: 'Vehicles', to: PATHS.vehicles, icon: Bus, permission: PERMISSIONS.vehicleRead },
      { label: 'Drivers', to: PATHS.drivers, icon: UserSquare2, permission: PERMISSIONS.driverRead },
      { label: 'Routes', to: PATHS.routes, icon: RouteIcon, permission: PERMISSIONS.routeRead },
      { label: 'Route Stops', to: PATHS.routeStops, icon: MapPin, permission: PERMISSIONS.routeRead },
      { label: 'Assignments', to: PATHS.transportAssignments, icon: UserCheck, permission: PERMISSIONS.transportAssignmentRead },
    ],
  },
  {
    title: 'Inventory',
    items: [
      { label: 'Assets', to: PATHS.assets, icon: Package, permission: PERMISSIONS.assetRead },
      { label: 'Asset Categories', to: PATHS.assetCategories, icon: Tags, permission: PERMISSIONS.assetCategoryRead },
      { label: 'Vendors', to: PATHS.vendors, icon: Truck, permission: PERMISSIONS.vendorRead },
      { label: 'Allocations', to: PATHS.assetAllocations, icon: ClipboardList, permission: PERMISSIONS.assetAllocationRead },
      { label: 'Maintenance', to: PATHS.assetMaintenance, icon: Wrench, permission: PERMISSIONS.assetMaintenanceRead },
      { label: 'Inventory Dashboard', to: PATHS.inventoryDashboard, icon: Gauge, permission: PERMISSIONS.assetRead },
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
