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
  School,
  FileText,
  TrendingUp,
  CreditCard,
  Folder,
  Wallet,
  Receipt,
  Building,
  Smartphone,
  FileX,
  RotateCcw,
  ShoppingCart,
  FileInput,
  Banknote,
  FileMinus,
  BookMarked,
  ArrowLeftRight,
  BarChart3,
} from 'lucide-react';

export interface NavItem {
  name: string;
  href: string;
  icon: any;
  permissions: string[]; // Empty array means no permission required (visible to all)
  children?: NavItem[];
}

// Update the navigationConfig to match your sidebarMenus structure
export const navigationConfig: NavItem[] = [
  {
    name: 'Dashboard',
    href: '/school/home',
    icon: LayoutDashboard,
    permissions: ['view_dashboard'], // Only users with dashboard permission can see this
  },
  {
    name: 'Academics',
    href: '/school/academics',
    icon: GraduationCap,
    permissions: ['view_academics', 'view_classroom', 'view_assessment'],
    children: [
      {
        name: 'Curricula',
        href: '/school/academics/curricula',
        icon: BookOpen,
        permissions: ['view_academics'],
      },
			{
				name: 'Academic Years',
				href: '/school/academics/academic-years',
        icon: Calendar,
        permissions: ['view_academics'],
      },
			{
				name: 'Streams',
				href: '/school/academics/streams',
				icon: Building,
				permissions: ['view_academics'],
			},
      {
        name: 'Classrooms',
        href: '/school/academics/classrooms',
        icon: School,
        permissions: ['view_classroom'],
      },
      {
        name: 'Attendance',
        href: '/school/academics/attendance',
        icon: Calendar,
        permissions: ['view_attendance', 'take_attendance'],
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
    name: 'People',
    href: '/school/people',
    icon: Users,
    permissions: ['view_student', 'view_parent', 'view_staff'],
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
    name: 'Finance',
    href: '/school/finance',
    icon: DollarSign,
    permissions: ['view_finance', 'view_invoice'],
    children: [
      {
        name: 'Fee Structures',
        href: '/school/finance/fee-structures',
        icon: FileText,
        permissions: ['view_fee_structure'],
      },
      {
        name: 'Invoices',
        href: '/school/finance/invoices',
        icon: Receipt,
        permissions: ['view_invoice'],
      },
      {
        name: 'Receipts',
        href: '/school/finance/receipts',
        icon: Wallet,
        permissions: ['view_receipt'],
      },
      {
        name: 'Mobile Money & Bank',
        href: '/school/finance/mobile-bank-payments',
        icon: Smartphone,
        permissions: ['view_finance'],
      },
      {
        name: 'Credit Notes',
        href: '/school/finance/credit-notes',
        icon: FileX,
        permissions: ['view_finance'],
      },
      {
        name: 'Refunds',
        href: '/school/finance/refunds',
        icon: RotateCcw,
        permissions: ['view_finance'],
      },
      {
        name: 'Expenses/Cash Purchases',
        href: '/school/finance/expenses',
        icon: ShoppingCart,
        permissions: ['view_finance'],
      },
      {
        name: 'Supplier Bills',
        href: '/school/finance/supplier-bills',
        icon: FileInput,
        permissions: ['view_finance'],
      },
      {
        name: 'Supplier Payments',
        href: '/school/finance/supplier-payments',
        icon: Banknote,
        permissions: ['view_finance'],
      },
      {
        name: 'Debit Notes',
        href: '/school/finance/debit-notes',
        icon: FileMinus,
        permissions: ['view_finance'],
      },
      {
        name: 'Journal Entries',
        href: '/school/finance/journal-entries',
        icon: BookMarked,
        permissions: ['view_finance'],
      },
      {
        name: 'Contra Entries',
        href: '/school/finance/contra-entries',
        icon: ArrowLeftRight,
        permissions: ['view_finance'],
      },
      {
        name: 'Chart of Accounts',
        href: '/school/finance/accounts',
        icon: BookOpen,
        permissions: ['view_account'],
      },
      {
        name: 'Reports',
        href: '/school/finance/reports',
        icon: BarChart3,
        permissions: ['view_finance_reports'],
      },
      {
        name: 'Finance Settings',
        href: '/school/finance/accounts',
        icon: Settings,
        permissions: ['manage_finance_settings'],
      },
    ],
  },
  {
    name: 'Settings',
    href: '/school/settings',
    icon: Settings,
    permissions: [],
    children: [
      {
        name: 'School Settings',
        href: '/school/settings',
        icon: Building2,
        permissions: [],
      },
      {
        name: 'Branches',
        href: '/school/branches',
        icon: Building2,
        permissions: ['view_branch'],
      },
      {
        name: 'Roles & Permissions',
        href: '/school/settings/roles',
        icon: Shield,
        permissions: ['view_role', 'manage_role'],
      },
    ],
  },
	{
		name: 'Profile',
		href: '/school/profile',
		icon: UserCircle,
		permissions: [],
	}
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