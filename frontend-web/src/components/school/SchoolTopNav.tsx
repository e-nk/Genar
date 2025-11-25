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
  Menu,
  X,
  Upload,
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { usePermissions } from '@/lib/permissions';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { cn } from "@/lib/utils";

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
    permissions: ['view_dashboard'],
    items: [{ label: 'Home', href: '/school/home', permissions: ['view_dashboard'] }],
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
    permissions: ['view_settings', 'view_branch', 'view_role'],
    items: [
      { label: 'School Settings', href: '/school/settings', permissions: ['view_settings'] },
      { label: 'Branches', href: '/school/branches', permissions: ['view_branch', 'create_branch'] },
      { label: 'Roles & Permissions', href: '/school/settings/roles', permissions: ['view_role', 'manage_role'] },
      { label: 'Data Import', href: '/school/settings/data-import', permissions: ['view_settings'] },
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
    case 'Data Import':
      return Upload;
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [branding, setBranding] = useState<SchoolBranding | null>(null);
  const [user, setUser] = useState<any>(null);
  const [branches, setBranches] = useState<any[]>([]);
  const [activeBranch, setActiveBranch] = useState<any>(null);
  const [showBranchMenu, setShowBranchMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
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

        const storedBranch = localStorage.getItem('active_branch');
        if (storedBranch) {
          const parsedBranch = JSON.parse(storedBranch);
          // Find the full branch details from our fetched branches
          const fullBranch = branchesWithDetails.find(b => b.id === parsedBranch.id);
          if (fullBranch) {
            setActiveBranch(fullBranch);
            localStorage.setItem('active_branch', JSON.stringify(fullBranch));
          } else {
            setActiveBranch(parsedBranch);
          }
        } else {
          const mainBranch = branchesWithDetails.find((b: any) => b.is_main);
          if (mainBranch) {
            setActiveBranch(mainBranch);
            localStorage.setItem('active_branch', JSON.stringify(mainBranch));
          }
        }
      } catch (error) {
        console.error('Failed to fetch branches:', error);
      }
    };

    const userStr = localStorage.getItem('user');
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
      localStorage.clear();
      toast.success('Logged out successfully');
      router.push('/school/portal');
    } catch (error) {
      console.error('Logout failed:', error);
      localStorage.clear();
      router.push('/school/portal');
    }
  };

  const switchBranch = async (branch: any) => {
    try {
      // Fetch full branch details to get logo_url
      const fullBranch = await api.get(`/api/school/branches/${branch.id}`);

      await api.post('/api/school/branches/switch', { branch_id: branch.id });
      setActiveBranch(fullBranch);
      localStorage.setItem('active_branch', JSON.stringify(fullBranch));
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
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/school/home" className="flex items-center gap-2 flex-shrink-0">
            <Image
              src={logoUrl}
              alt="School Logo"
              width={120}
              height={60}
              className="object-contain max-h-10"
            />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center flex-1 justify-center px-8">
            <NavigationMenu>
              <NavigationMenuList className="gap-1">
                {filteredMainNav.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.items.some((sub) => pathname.startsWith(sub.href));

                  // Dashboard is a direct link
                  if (item.label === 'Dashboard') {
                    return (
                      <NavigationMenuItem key={item.label}>
                        <Link
                          href="/school/home"
                          className={cn(
                            "inline-flex items-center gap-2 px-4 py-2.5 text-base font-medium rounded-md transition-colors",
                            pathname === item.items[0].href
                              ? "text-white hover:text-white"
                              : "text-gray-700 hover:bg-gray-100"
                          )}
                          style={
                            pathname === item.items[0].href
                              ? { backgroundColor: primaryColor }
                              : undefined
                          }
                        >
                          <Icon className="w-0 h-0" />
                          <span>{item.label}</span>
                        </Link>
                      </NavigationMenuItem>
                    );
                  }

                  // Dropdown menu items
                  return (
                    <NavigationMenuItem key={item.label}>
                      <NavigationMenuTrigger
                        className={cn(
                          "inline-flex items-center gap-2 px-4 py-2.5 text-base font-medium transition-colors",
                          isActive && "text-white hover:text-white data-[state=open]:text-white"
                        )}
                        style={isActive ? { backgroundColor: primaryColor } : undefined}
                      >
                        <Icon className="w-5 h-5" />
                        <span>{item.label}</span>
                      </NavigationMenuTrigger>
                      <NavigationMenuContent>
                        <div className="w-[500px] p-4 bg-white">
                          <div className="mb-3 flex items-center gap-3 pb-3 border-b">
                            <div
                              className="p-2 rounded-lg"
                              style={{ backgroundColor: `${primaryColor}20` }}
                            >
                              <Icon className="w-5 h-5" style={{ color: primaryColor }} />
                            </div>
                            <div>
                              <h3 className="font-semibold text-gray-900">{item.label}</h3>
                              <p className="text-xs text-gray-500">Navigate {item.label.toLowerCase()} sections</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {item.items.map((subItem) => {
                              const SubIcon = getSubItemIcon(subItem.label);
                              const isSubActive = pathname === subItem.href || pathname.startsWith(subItem.href + '/');

                              return (
                                <Link
                                  key={subItem.href}
                                  href={subItem.href}
                                  className={cn(
                                    "flex items-start gap-3 p-3 rounded-lg transition-colors",
                                    isSubActive ? "bg-blue-50" : "hover:bg-gray-50"
                                  )}
                                >
                                  <div
                                    className="p-2 rounded-md flex-shrink-0"
                                    style={{
                                      backgroundColor: isSubActive ? primaryColor : `${primaryColor}15`,
                                    }}
                                  >
                                    <SubIcon
                                      className="w-4 h-4"
                                      style={{
                                        color: isSubActive ? 'white' : primaryColor
                                      }}
                                    />
                                  </div>
                                  <div>
                                    <div className="font-medium text-sm text-gray-900">
                                      {subItem.label}
                                    </div>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                      Manage {subItem.label.toLowerCase()}
                                    </p>
                                  </div>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </NavigationMenuContent>
                    </NavigationMenuItem>
                  );
                })}
              </NavigationMenuList>
            </NavigationMenu>
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Branch Selector - Hidden on mobile, only visible to admins */}
            {isSuperAdmin && isMultiBranch && activeBranch && (
              <div className="relative hidden md:block">
                <button
                  onClick={() => setShowBranchMenu(!showBranchMenu)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  {activeBranch.logo_url ? (
                    <div className="w-6 h-6 rounded overflow-hidden flex-shrink-0">
                      <Image
                        src={activeBranch.logo_url}
                        alt={activeBranch.name}
                        width={24}
                        height={24}
                        className="object-contain"
                      />
                    </div>
                  ) : (
                    <div
                      className="p-1 rounded flex-shrink-0"
                      style={{ backgroundColor: '#D0E76A' }}
                    >
                      <Building2 className="w-3 h-3 text-gray-800" />
                    </div>
                  )}
                  <span className="text-xs font-medium text-gray-900 max-w-[100px] truncate">
                    {activeBranch.name}
                  </span>
                  <ChevronDown className="w-3 h-3 text-gray-500" />
                </button>

                {showBranchMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowBranchMenu(false)}
                    />
                    <div className="absolute top-full right-0 mt-2 bg-white rounded-lg shadow-xl border border-gray-200 p-2 z-50 min-w-[240px]">
                      <div className="mb-2 px-2">
                        <p className="text-xs font-semibold text-gray-500 uppercase">Switch Branch</p>
                      </div>
                      <div className="space-y-1">
                        {branches.map((branch) => (
                          <button
                            key={branch.id}
                            onClick={() => switchBranch(branch)}
                            className={cn(
                              "w-full text-left px-2 py-2 rounded-md hover:bg-gray-100 transition-colors",
                              activeBranch?.id === branch.id && "bg-blue-50"
                            )}
                          >
                            <div className="flex items-center gap-2">
                              {branch.logo_url ? (
                                <div className="w-6 h-6 rounded overflow-hidden flex-shrink-0">
                                  <Image
                                    src={branch.logo_url}
                                    alt={branch.name}
                                    width={24}
                                    height={24}
                                    className="object-contain"
                                  />
                                </div>
                              ) : (
                                <div
                                  className="p-1 rounded flex-shrink-0"
                                  style={{ backgroundColor: '#D0E76A' }}
                                >
                                  <Building2 className="w-3 h-3 text-gray-800" />
                                </div>
                              )}
                              {activeBranch?.id === branch.id && (
                                <Check className="w-3 h-3 text-blue-600 flex-shrink-0" />
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-900 truncate">
                                  {branch.name}
                                </p>
                                {branch.is_main && (
                                  <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
                                    Main
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Notifications - Hidden on small mobile */}
            <button className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors hidden sm:block">
              <Bell className="w-5 h-5 text-gray-600" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
            </button>

            {/* User Avatar with Dropdown */}
            <div className="relative hidden sm:block">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-semibold"
                  style={{ backgroundColor: primaryColor }}
                >
                  {user?.first_name?.[0]}{user?.last_name?.[0]}
                </div>
                <span className="text-sm font-medium text-gray-700">
                  {user?.first_name} {user?.last_name}
                </span>
                <ChevronDown className="w-4 h-4 text-gray-500" />
              </button>

              {showUserMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowUserMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl border border-gray-200 z-50">
                    <div className="p-1">
                      <Link
                        href="/school/profile"
                        onClick={() => setShowUserMenu(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors text-sm text-gray-700"
                      >
                        <UserCircle className="w-4 h-4" />
                        Profile
                      </Link>
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          handleLogout();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-red-50 transition-colors text-sm text-red-600"
                      >
                        <LogOut className="w-4 h-4" />
                        Logout
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Mobile User Avatar - Just initials */}
            <div className="sm:hidden">
              <Link href="/school/profile">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-semibold"
                  style={{ backgroundColor: primaryColor }}
                >
                  {user?.first_name?.[0]}{user?.last_name?.[0]}
                </div>
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5 text-gray-600" />
              ) : (
                <Menu className="w-5 h-5 text-gray-600" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu - Slide from top */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-gray-200 bg-white">
          <div className="px-4 py-3 space-y-1 max-h-[calc(100vh-4rem)] overflow-y-auto">
            {filteredMainNav.map((item) => {
              const Icon = item.icon;
              const isActive = item.items.some((sub) => pathname.startsWith(sub.href));

              return (
                <div key={item.label} className="space-y-1">
                  <div
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium",
                      isActive ? "text-white" : "text-gray-700"
                    )}
                    style={isActive ? { backgroundColor: primaryColor } : { backgroundColor: '#f3f4f6' }}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </div>
                  <div className="pl-6 space-y-1">
                    {item.items.map((subItem) => {
                      const SubIcon = getSubItemIcon(subItem.label);
                      const isSubActive = pathname === subItem.href || pathname.startsWith(subItem.href + '/');

                      return (
                        <Link
                          key={subItem.href}
                          href={subItem.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={cn(
                            "flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors",
                            isSubActive ? "bg-blue-50 text-blue-700 font-medium" : "text-gray-600 hover:bg-gray-50"
                          )}
                        >
                          <SubIcon className="w-4 h-4" />
                          {subItem.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Mobile Branch Selector */}
            {isMultiBranch && activeBranch && (
              <div className="pt-3 mt-3 border-t border-gray-200">
                <p className="text-xs font-semibold text-gray-500 uppercase px-3 mb-2">Switch Branch</p>
                <div className="space-y-1">
                  {branches.map((branch) => (
                    <button
                      key={branch.id}
                      onClick={() => {
                        switchBranch(branch);
                        setMobileMenuOpen(false);
                      }}
                      className={cn(
                        "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors",
                        activeBranch?.id === branch.id ? "bg-blue-50" : "hover:bg-gray-50"
                      )}
                    >
                      {branch.logo_url ? (
                        <Image
                          src={branch.logo_url}
                          alt={branch.name}
                          width={20}
                          height={20}
                          className="rounded"
                        />
                      ) : (
                        <Building2 className="w-4 h-4" />
                      )}
                      <span className="font-medium">{branch.name}</span>
                      {activeBranch?.id === branch.id && (
                        <Check className="w-4 h-4 text-blue-600 ml-auto" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Mobile Logout */}
            <div className="pt-3 mt-3 border-t border-gray-200">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
