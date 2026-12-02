import {
  Activity,
  Archive,
  ClipboardCheck,
  Database,
  FileSearch,
  GitBranch,
  History,
  LayoutDashboard,
  ListTodo,
  Settings,
  ShieldCheck,
  UploadCloud,
  UserCircle,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  section: 'main' | 'settings';
  breadcrumb: string;
}

export const ADMIN_NAV_ITEMS: NavItem[] = [
  {
    label: 'Overview',
    path: '/admin/dashboard',
    icon: LayoutDashboard,
    section: 'main',
    breadcrumb: 'Operations / Overview',
  },
  {
    label: 'Intelligence Records',
    path: '/admin/records',
    icon: Database,
    section: 'main',
    breadcrumb: 'Operations / Intelligence Records',
  },
  {
    label: 'Employees',
    path: '/admin/employees',
    icon: Users,
    section: 'main',
    breadcrumb: 'Operations / Employees',
  },
  {
    label: 'Assignments',
    path: '/admin/assignments',
    icon: ClipboardCheck,
    section: 'main',
    breadcrumb: 'Operations / Assignments',
  },
  {
    label: 'Import & Distribution',
    path: '/admin/import-distribution',
    icon: UploadCloud,
    section: 'main',
    breadcrumb: 'Pipelines / Import & Distribution',
  },
  {
    label: 'Ingestion Runs',
    path: '/admin/ingestion-runs',
    icon: GitBranch,
    section: 'main',
    breadcrumb: 'Pipelines / Ingestion Runs',
  },
  {
    label: 'Marketing Activity',
    path: '/admin/marketing-activity',
    icon: Activity,
    section: 'main',
    breadcrumb: 'Reporting / Marketing Activity',
  },
  {
    label: 'Marketed Archive',
    path: '/admin/marketed-archive',
    icon: Archive,
    section: 'main',
    breadcrumb: 'Reporting / Marketed Archive',
  },
  {
    label: 'Distribution Settings',
    path: '/admin/settings/distribution',
    icon: Settings,
    section: 'settings',
    breadcrumb: 'Administration / Distribution Settings',
  },
  {
    label: 'Audit Logs',
    path: '/admin/audit-logs',
    icon: FileSearch,
    section: 'settings',
    breadcrumb: 'Administration / Audit Logs',
  },
  {
    label: 'Account',
    path: '/admin/account',
    icon: UserCircle,
    section: 'settings',
    breadcrumb: 'Administration / Account',
  },
];

export const EMPLOYEE_NAV_ITEMS: NavItem[] = [
  {
    label: 'My Dashboard',
    path: '/employee/dashboard',
    icon: LayoutDashboard,
    section: 'main',
    breadcrumb: 'Workspace / My Dashboard',
  },
  {
    label: 'My Work Queue',
    path: '/employee/work-queue',
    icon: ListTodo,
    section: 'main',
    breadcrumb: 'Workspace / My Work Queue',
  },
  {
    label: 'My Call Archive',
    path: '/employee/call-archive',
    icon: History,
    section: 'main',
    breadcrumb: 'Workspace / My Call Archive',
  },
  {
    label: 'My Account',
    path: '/employee/account',
    icon: UserCircle,
    section: 'settings',
    breadcrumb: 'Account / My Account',
  },
];

export const ROLE_BADGE_ICON = ShieldCheck;
