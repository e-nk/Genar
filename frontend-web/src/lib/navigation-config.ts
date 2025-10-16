import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Calendar,
  ClipboardCheck,
  DollarSign,
  MessageSquare,
  Settings,
  BookOpen,
  AlertCircle,
  Bus,
  Package,
  Building2,
  Shield,
  UserPlus,
  UserCircle,
  School
} from 'lucide-react';

export interface NavItem {
  name: string;
  href: string;
  icon: any;
  permissions: string[]; // Empty array means no permission required (visible to all)
  children?: NavItem[];
}

export const navigationConfig: NavItem[] = [
  {
    name: 'Dashboard',
    href: '/school/dashboard',
    icon: LayoutDashboard,
    permissions: [], // Dashboard visible to everyone
  },
  {
    name: 'People',
    href: '/school/people',
    icon: Users,
    permissions: ['view_student', 'view_parent', 'view_staff', 'view_people'],
    children: [
      {
        name: 'Students',
        href: '/school/students',
        icon: GraduationCap,
        permissions: ['view_student'],
      },
      {
        name: 'Parents',
        href: '/school/parents',
        icon: UserCircle,
        permissions: ['view_parent'],
      },
      {
        name: 'Employees',
        href: '/school/people/employees',
        icon: UserPlus,
        permissions: ['view_staff'],
      },
    ],
  },
  {
    name: 'Academics',
    href: '/school/academics',
    icon: School,
    permissions: ['view_academics', 'view_classroom', 'view_assessment'],
    children: [
      {
        name: 'Curricula',
        href: '/school/academics/curricula',
        icon: BookOpen,
        permissions: ['view_academics'],
      },
      {
        name: 'Classrooms',
        href: '/school/academics/classrooms',
        icon: School,
        permissions: ['view_classroom'],
      },
      {
        name: 'Assessments',
        href: '/school/academics/assessments',
        icon: ClipboardCheck,
        permissions: ['view_assessment'],
      },
    ],
  },
  {
    name: 'Attendance',
    href: '/school/attendance',
    icon: Calendar,
    permissions: ['view_attendance', 'take_attendance'],
  },
  {
    name: 'Discipline',
    href: '/school/discipline',
    icon: AlertCircle,
    permissions: ['view_discipline', 'create_incident'],
  },
  {
    name: 'Communication',
    href: '/school/communication',
    icon: MessageSquare,
    permissions: ['view_sms', 'view_email', 'create_sms', 'create_email'],
  },
  {
    name: 'Finance',
    href: '/school/finance',
    icon: DollarSign,
    permissions: ['view_finance', 'view_invoice', 'view_receipt'],
  },
  {
    name: 'Transport',
    href: '/school/transport',
    icon: Bus,
    permissions: ['view_transport', 'view_route', 'view_vehicle'],
  },
  {
    name: 'Inventory',
    href: '/school/inventory',
    icon: Package,
    permissions: ['view_store', 'manage_store_item'],
  },
  {
    name: 'Settings',
    href: '/school/settings',
    icon: Settings,
    permissions: [], // Settings visible to all, but individual pages will check permissions
    children: [
      {
        name: 'School Profile',
        href: '/school/settings',
        icon: Building2,
        permissions: [],
      },
      {
        name: 'Branches',
        href: '/school/settings/branches',
        icon: Building2,
        permissions: ['view_branch', 'create_branch'],
      },
      {
        name: 'Academic Years',
        href: '/school/settings/academic-years',
        icon: Calendar,
        permissions: ['manage_academic_years'],
      },
      {
        name: 'Roles & Permissions',
        href: '/school/settings/roles',
        icon: Shield,
        permissions: ['view_role', 'manage_role'],
      },
    ],
  },
];

/**
 * Filter navigation items based on user permissions
 */
export function filterNavByPermissions(
  navItems: NavItem[],
  userPermissions: string[],
  isSuperAdmin: boolean
): NavItem[] {
  // Super admin sees everything
  if (isSuperAdmin) {
    return navItems;
  }

  return navItems
    .map((item) => {
      // Check if user has any of the required permissions
      const hasPermission =
        item.permissions.length === 0 || // No permissions required
        item.permissions.some((perm) => userPermissions.includes(perm));

      if (!hasPermission) {
        return null; // User doesn't have permission for this item
      }

      // If item has children, filter them too
      if (item.children) {
        const filteredChildren = filterNavByPermissions(
          item.children,
          userPermissions,
          isSuperAdmin
        );

        // Only include parent if it has visible children or direct permission
        if (filteredChildren.length === 0 && item.permissions.length > 0) {
          return null;
        }

        return {
          ...item,
          children: filteredChildren,
        };
      }

      return item;
    })
    .filter((item): item is NavItem => item !== null);
}