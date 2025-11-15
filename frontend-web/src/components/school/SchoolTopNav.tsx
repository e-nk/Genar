'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  DollarSign,
  Calendar,
  FileText,
  Settings,
  Bell,
  LogOut,
  ChevronDown,
  Building2,
  Check,
  BookOpenText,
  UserCheck,
  DoorOpen,
  Shield,
  UserCircle,
  UserPlus,
	Building,
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { usePermissions } from '@/lib/permissions';

interface SchoolBranding {
  school_logo_url: string | null;
  primary_color: string;
  secondary_color: string;
}

interface SubMenuItem {
  label: string;
  href: string;
  permissions: string[];
}

interface MenuSection {
  label: string;
  icon: any;
  items: SubMenuItem[];
  permissions: string[];
}

const sidebarMenus: Record<string, MenuSection> = {
  dashboard: {
    label: 'Dashboard',
    icon: LayoutDashboard,
    permissions: [],
    items: [{ label: 'Home', href: '/school/home', permissions: [] }],
  },
  academics: {
    label: 'Academics',
    icon: GraduationCap,
    permissions: ['view_academics', 'view_classroom', 'view_assessment'],
    items: [
      { label: 'Curricula', href: '/school/academics/curricula', permissions: ['view_academics'] },
			{ label: 'Academic Years', href: '/school/academics/academic-years', permissions: ['view_academic_year', 'create_academic_year'] },
			{ label: 'Streams', href: '/school/academics/streams', permissions: ['view_stream', 'create_stream'] },
      { label: 'Classrooms', href: '/school/academics/classrooms', permissions: ['view_classroom'] },
      { label: 'Attendance', href: '/school/academics/attendance', permissions: ['view_attendance', 'take_attendance'] },
			{ label: 'Assessments', href: '/school/academics/assessments', permissions: ['view_assessment'] },
    ],
  },
  people: {
    label: 'People',
    icon: Users,
    permissions: ['view_student', 'view_parent', 'view_staff', 'view_people'],
    items: [
      { label: 'Students', href: '/school/students', permissions: ['view_student'] },
      { label: 'Parents', href: '/school/parents', permissions: ['view_parent'] },
      { label: 'Employees', href: '/school/people/employees', permissions: ['view_staff'] },
    ],
  },
  finance: {
    label: 'Finance',
    icon: DollarSign,
    permissions: ['view_finance', 'view_invoice', 'view_receipt'],
    items: [
      { label: 'Fee Structures', href: '/school/finance/fee-structures', permissions: ['view_fee_structure', 'create_fee_structure'] },
      { label: 'Invoices', href: '/school/finance/invoices', permissions: ['view_invoice'] },
      { label: 'Receipts', href: '/school/finance/receipts', permissions: ['view_receipt'] },
      { label: 'Reports', href: '/school/finance/reports', permissions: ['view_finance_reports'] },
    ],
  },
  settings: {
    label: 'Settings',
    icon: Settings,
    permissions: [],
    items: [
      { label: 'School Settings', href: '/school/settings', permissions: [] },
      { label: 'Branches', href: '/school/branches', permissions: ['view_branch', 'create_branch'] },
      { label: 'Roles & Permissions', href: '/school/settings/roles', permissions: ['view_role', 'manage_role'] },
    ],
  },
};

const getSubItemIcon = (label: string) => {
  switch (label) {
    case 'Curricula':
			return BookOpenText;
		case 'Academic Years':
      return Calendar;
		case 'Streams':
			return Building;
    case 'Subjects':
      return BookOpenText;
    case 'Classrooms':
    case 'Classes':
      return DoorOpen;
    case 'Attendance':
      return UserCheck;
    case 'Fee Structures':
    case 'Invoices':
    case 'Receipts':
    case 'Reports':
      return FileText;
    case 'Students':
    case 'All Students':
      return GraduationCap;
    case 'Parents':
    case 'All Parents':
      return UserCircle;
    case 'Employees':
    case 'Staff':
    case 'All Staff':
      return UserPlus;
    case 'Branches':
      return Building2;
    case 'School Settings':
    case 'Branding':
    case 'School Info':
    case 'Security':
      return Settings;
    case 'Roles & Permissions':
      return Shield;
    default:
      return Check;
  }
};

// Helper function to check if user has any of the required permissions
function hasAnyPermission(userPermissions: string[], requiredPermissions: string[], isSuperAdmin: boolean): boolean {
  if (isSuperAdmin) return true;
  if (requiredPermissions.length === 0) return true; // No permissions required
  return requiredPermissions.some(perm => userPermissions.includes(perm));
}

export default function SchoolTopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [branding, setBranding] = useState<SchoolBranding | null>(null);
  const [user, setUser] = useState<any>(null);
  const [branches, setBranches] = useState<any[]>([]);
  const [activeBranch, setActiveBranch] = useState<any>(null);
  const [showBranchMenu, setShowBranchMenu] = useState(false);
  const [isMultiBranch, setIsMultiBranch] = useState(false);
  
  // Get user permissions
  const { permissions, isSuperAdmin, loading: permissionsLoading } = usePermissions();
  const [filteredMainNav, setFilteredMainNav] = useState<MenuSection[]>([]);

  useEffect(() => {
    // Fetch branding
    const fetchBranding = async () => {
      try {
        const data = await api.get<SchoolBranding>('/api/school/branding');
        setBranding(data);
      } catch (error) {
        console.error('Failed to fetch branding:', error);
      }
    };

    // Fetch branches
    const fetchBranches = async () => {
      try {
        const data = await api.get<{ branches: any[] }>('/api/school/branches');

        // Fetch full details for all branches to get logo_url
        const branchesWithDetails = await Promise.all(
          data.branches.map(async (branch) => {
            try {
              const fullBranch = await api.get(`/api/school/branches/${branch.id}`);
              return fullBranch;
            } catch {
              return branch;
            }
          })
        );

        setBranches(branchesWithDetails);
        setIsMultiBranch(branchesWithDetails.length > 1);

        const storedBranch = sessionStorage.getItem('active_branch');
        if (storedBranch) {
          const parsedBranch = JSON.parse(storedBranch);
          // Find the full branch details from our fetched branches
          const fullBranch = branchesWithDetails.find(b => b.id === parsedBranch.id);
          if (fullBranch) {
            setActiveBranch(fullBranch);
            sessionStorage.setItem('active_branch', JSON.stringify(fullBranch));
          } else {
            setActiveBranch(parsedBranch);
          }
        } else {
          const mainBranch = branchesWithDetails.find((b: any) => b.is_main);
          if (mainBranch) {
            setActiveBranch(mainBranch);
            sessionStorage.setItem('active_branch', JSON.stringify(mainBranch));
          }
        }
      } catch (error) {
        console.error('Failed to fetch branches:', error);
      }
    };

    const userStr = sessionStorage.getItem('user');
    if (userStr) {
      setUser(JSON.parse(userStr));
    }

    fetchBranding();
    fetchBranches();
  }, []);

  // Filter navigation based on permissions
  useEffect(() => {
    if (!permissionsLoading) {
      const allNavItems = [
        sidebarMenus.dashboard,
        sidebarMenus.academics,
        sidebarMenus.people,
        sidebarMenus.finance,
        sidebarMenus.settings,
      ];
      
      // Filter menu sections
      const filtered = allNavItems
        .map(section => {
          // Check if user has permission for this section
          const hasSectionPermission = hasAnyPermission(permissions, section.permissions, isSuperAdmin);
          
          if (!hasSectionPermission) return null;
          
          // Filter items within the section
          const filteredItems = section.items.filter(item =>
            hasAnyPermission(permissions, item.permissions, isSuperAdmin)
          );
          
          // Only include section if it has visible items
          if (filteredItems.length === 0 && section.permissions.length > 0) return null;
          
          return {
            ...section,
            items: filteredItems
          };
        })
        .filter((section): section is MenuSection => section !== null);
      
      setFilteredMainNav(filtered);
    }
  }, [permissions, isSuperAdmin, permissionsLoading]);

  const handleLogout = async () => {
    try {
      await api.post('/api/school/auth/logout');
      sessionStorage.clear();
      toast.success('Logged out successfully');
      router.push('/school/portal');
    } catch (error) {
      console.error('Logout failed:', error);
      sessionStorage.clear();
      router.push('/school/portal');
    }
  };

  const switchBranch = async (branch: any) => {
    try {
      // Fetch full branch details to get logo_url
      const fullBranch = await api.get(`/api/school/branches/${branch.id}`);

      await api.post('/api/school/branches/switch', { branch_id: branch.id });
      setActiveBranch(fullBranch);
      sessionStorage.setItem('active_branch', JSON.stringify(fullBranch));
      setShowBranchMenu(false);
      toast.success(`Switched to ${branch.name}`);
      window.location.reload();
    } catch (error) {
      toast.error('Failed to switch branch');
    }
  };

  const logoUrl = branding?.school_logo_url || '/logo.png';
  const primaryColor = branding?.primary_color || '#0F1932';

  return (
    <>
      {/* Backdrop */}
      {(openMenu || showBranchMenu) && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
          onMouseEnter={() => {
            setOpenMenu(null);
            setShowBranchMenu(false);
          }}
        />
      )}

      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="px-6 py-3">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <Link href="/school/home" className="flex items-center gap-3">
              <Image
                src={logoUrl}
                alt="School Logo"
                width={150}
                height={80}
                className="object-contain max-h-12"
              />
            </Link>

            {/* Navigation Menu */}
            <div className="flex items-center gap-2">
              {filteredMainNav.map((item) => {
                const Icon = item.icon;
                const isActive = item.items.some((sub) => pathname.startsWith(sub.href));
                const isOpen = openMenu === item.label;

                // Dashboard is a direct link
                if (item.label === 'Dashboard') {
                  return (
                    <Link
                      key={item.label}
                      href="/school/home"
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-base font-medium transition-all ${
                        pathname === item.items[0].href
                          ? 'text-white'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                      style={
                        pathname === item.items[0].href
                          ? { backgroundColor: primaryColor }
                          : undefined
                      }
                    >
                      <Icon className="w-5 h-5" />
                      {item.label}
                    </Link>
                  );
                }

                // Dropdown menu items
                return (
                  <div
                    key={item.label}
                    className="relative"
                    onMouseEnter={() => setOpenMenu(item.label)}
                    onMouseLeave={() => setOpenMenu(null)}
                  >
                    <button
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-base font-medium transition-all ${
                        isActive || isOpen
                          ? 'text-white'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                      style={
                        isActive || isOpen
                          ? { backgroundColor: primaryColor }
                          : undefined
                      }
                    >
                      <Icon className="w-5 h-5" />
                      {item.label}
                      <ChevronDown className="w-4 h-4" />
                    </button>

                    {/* Dropdown */}
                    {isOpen && item.items && item.items.length > 0 && (
                      <>
                        <div className="absolute top-full left-0 right-0 h-2" />

                        <div className="absolute top-full left-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-200 p-6 z-50 min-w-[600px]">
                          <div className="mb-4 flex items-center gap-3 pb-4 border-b border-gray-200">
                            <div
                              className="p-2 rounded-lg"
                              style={{ backgroundColor: `${primaryColor}20` }}
                            >
                              <Icon
                                className="w-6 h-6"
                                style={{ color: primaryColor }}
                              />
                            </div>
                            <div>
                              <h3 className="text-xl font-bold text-gray-900">
                                {item.label}
                              </h3>
                              <p className="text-sm text-gray-500">
                                Navigate {item.label.toLowerCase()} sections
                              </p>
                            </div>
                          </div>

                          {/* Grid layout for sub-items */}
                          <div className="grid grid-cols-3 gap-3">
                            {item.items.map((subItem) => {
                              const SubIcon = getSubItemIcon(subItem.label);
                              const isSubItemActive = pathname === subItem.href || pathname.startsWith(subItem.href + '/');

                              return (
                                <Link
                                  key={subItem.href}
                                  href={subItem.href}
                                  className={`flex flex-col items-center gap-2 p-4 rounded-xl transition-all group text-center ${
                                    isSubItemActive ? 'bg-blue-50' : 'hover:bg-gray-50'
                                  }`}
                                >
                                  <div
                                    className="p-3 rounded-lg transition-colors"
                                    style={{
                                      backgroundColor: isSubItemActive ? primaryColor : `${primaryColor}20`,
                                    }}
                                  >
                                    <SubIcon
                                      className={`w-6 h-6 transition-colors ${isSubItemActive ? 'text-white' : ''}`}
                                      style={isSubItemActive ? undefined : { color: primaryColor }}
                                    />
                                  </div>
                                  <div>
                                    <h4 className="text-sm font-semibold text-gray-900 mb-1">
                                      {subItem.label}
                                    </h4>
                                    <p className="text-xs text-gray-500 leading-snug">
                                      Go to {subItem.label.toLowerCase()}
                                    </p>
                                  </div>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Right Side - Branch Selector + Actions */}
            <div className="flex items-center gap-4">
              {/* Branch Selector */}
              {isMultiBranch && activeBranch && (
                <div className="relative">
                  <button
                    onClick={() => setShowBranchMenu(!showBranchMenu)}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                  >
                    {activeBranch.logo_url ? (
                      <div className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0">
                        <Image
                          src={activeBranch.logo_url}
                          alt={activeBranch.name}
                          width={32}
                          height={32}
                          className="object-contain"
                        />
                      </div>
                    ) : (
                      <div
                        className="p-1.5 rounded-lg flex-shrink-0"
                        style={{ backgroundColor: '#D0E76A' }}
                      >
                        <Building2 className="w-4 h-4 text-gray-800" />
                      </div>
                    )}
                    <div className="text-left">
                      <p className="text-xs text-gray-500">Branch</p>
                      <p className="text-sm font-medium text-gray-900">
                        {activeBranch.name}
                      </p>
                    </div>
                    <ChevronDown className="w-4 h-4 text-gray-500" />
                  </button>

                  {showBranchMenu && (
                    <div className="absolute top-full right-0 mt-2 bg-white rounded-xl shadow-2xl border border-gray-200 p-3 z-50 min-w-[280px]">
                      <div className="mb-3 px-2">
                        <p className="text-xs font-semibold text-gray-500 uppercase">
                          Switch Branch
                        </p>
                      </div>
                      <div className="space-y-1">
                        {branches.map((branch) => (
                          <button
                            key={branch.id}
                            onClick={() => switchBranch(branch)}
                            className={`w-full text-left px-3 py-2.5 rounded-lg hover:bg-gray-100 transition-colors ${
                              activeBranch?.id === branch.id ? 'bg-blue-50' : ''
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              {branch.logo_url ? (
                                <div className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0">
                                  <Image
                                    src={branch.logo_url}
                                    alt={branch.name}
                                    width={32}
                                    height={32}
                                    className="object-contain"
                                  />
                                </div>
                              ) : (
                                <div
                                  className="p-1.5 rounded-lg flex-shrink-0"
                                  style={{ backgroundColor: '#D0E76A' }}
                                >
                                  <Building2 className="w-4 h-4 text-gray-800" />
                                </div>
                              )}
                              {activeBranch?.id === branch.id && (
                                <Check className="w-4 h-4 text-blue-600 flex-shrink-0" />
                              )}
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900">
                                  {branch.name}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <p className="text-xs text-gray-500">
                                    {branch.code}
                                  </p>
                                  {branch.is_main && (
                                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                                      Main
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {isMultiBranch && <div className="w-px h-8 bg-gray-200" />}

              {/* Notifications */}
              <button className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors">
                <Bell className="w-5 h-5 text-gray-600" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              </button>

              {/* Settings */}
              <Link
                href="/school/settings"
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <Settings className="w-5 h-5 text-gray-600" />
              </Link>

              {/* User Menu */}
              <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900">
                    {user?.first_name} {user?.last_name}
                  </p>
                  <p className="text-xs text-gray-500 capitalize">
                    {user?.role}
                  </p>
                </div>
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
                  style={{ backgroundColor: primaryColor }}
                >
                  {user?.first_name?.[0]}
                  {user?.last_name?.[0]}
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5 text-gray-600" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}