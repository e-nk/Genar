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
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';

interface MenuItem {
  label: string;
  href?: string;
  icon: any;
  subItems?: {
    label: string;
    href: string;
    icon: any;
    description: string;
  }[];
}

interface SchoolBranding {
  school_logo_url: string | null;
  primary_color: string;
  secondary_color: string;
}

const menuItems: MenuItem[] = [
  {
    label: 'Dashboard',
    href: '/school/home',
    icon: LayoutDashboard,
  },
  {
    label: 'Academics',
    icon: GraduationCap,
    subItems: [
      {
        label: 'Classes',
        href: '/school/academics/classes',
        icon: GraduationCap,
        description: 'Manage classes and sections',
      },
      {
        label: 'Subjects',
        href: '/school/academics/subjects',
        icon: FileText,
        description: 'Configure subjects',
      },
      {
        label: 'Terms',
        href: '/school/academics/terms',
        icon: Calendar,
        description: 'Manage academic terms',
      },
    ],
  },
  {
    label: 'People',
    icon: Users,
    subItems: [
      {
        label: 'Students',
        href: '/school/students',
        icon: Users,
        description: 'Manage student records',
      },
      {
        label: 'Staff',
        href: '/school/staff',
        icon: Users,
        description: 'Manage staff members',
      },
      {
        label: 'Parents',
        href: '/school/parents',
        icon: Users,
        description: 'Parent information',
      },
    ],
  },
  {
    label: 'Finance',
    icon: DollarSign,
    subItems: [
      {
        label: 'Fee Structures',
        href: '/school/finance/fee-structures',
        icon: DollarSign,
        description: 'Configure fee structures',
      },
      {
        label: 'Invoices',
        href: '/school/finance/invoices',
        icon: FileText,
        description: 'Manage invoices',
      },
      {
        label: 'Receipts',
        href: '/school/finance/receipts',
        icon: FileText,
        description: 'View receipts',
      },
    ],
  },
];

export default function SchoolTopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [branding, setBranding] = useState<SchoolBranding | null>(null);
  const [user, setUser] = useState<any>(null);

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

    // Get user from session
    const userStr = sessionStorage.getItem('user');
    if (userStr) {
      setUser(JSON.parse(userStr));
    }

    fetchBranding();
  }, []);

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

  const logoUrl = branding?.school_logo_url || '/logo.png';
  const primaryColor = branding?.primary_color || '#0F1932';

  return (
    <>
      {/* Backdrop */}
      {openMenu && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
          onMouseEnter={() => setOpenMenu(null)}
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
                height={50}
                className="object-contain max-h-12"
              />
            </Link>

            {/* Navigation Menu */}
            <div className="flex items-center gap-2">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.subItems &&
                    item.subItems.some((sub) => pathname.startsWith(sub.href)));
                const isOpen = openMenu === item.label;

                if (item.href) {
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-base font-medium transition-all ${
                        isActive
                          ? 'text-white'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                      style={
                        isActive
                          ? { backgroundColor: primaryColor }
                          : undefined
                      }
                    >
                      <Icon className="w-5 h-5" />
                      {item.label}
                    </Link>
                  );
                }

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
                    {isOpen && item.subItems && (
                      <div className="absolute top-full left-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-200 p-6 z-50 min-w-[500px]">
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
                              Manage your {item.label.toLowerCase()}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3">
                          {item.subItems.map((subItem) => {
                            const SubIcon = subItem.icon;
                            return (
                              <Link
                                key={subItem.href}
                                href={subItem.href}
                                className="flex items-start gap-3 p-4 rounded-xl hover:bg-blue-50 transition-all group"
                              >
                                <div
                                  className="p-2.5 rounded-lg transition-colors"
                                  style={{
                                    backgroundColor: `${primaryColor}20`,
                                  }}
                                >
                                  <SubIcon
                                    className="w-5 h-5 transition-colors"
                                    style={{ color: primaryColor }}
                                  />
                                </div>
                                <div className="flex-1">
                                  <h4 className="text-base font-semibold text-gray-900 mb-1">
                                    {subItem.label}
                                  </h4>
                                  <p className="text-sm text-gray-500">
                                    {subItem.description}
                                  </p>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Right Side Actions */}
            <div className="flex items-center gap-4">
              <button className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors">
                <Bell className="w-5 h-5 text-gray-600" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              </button>

              <Link
                href="/school/settings"
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <Settings className="w-5 h-5 text-gray-600" />
              </Link>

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