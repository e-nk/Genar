'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  GraduationCap,
  Users,
  DollarSign,
  FileText,
  Calendar,
  Settings,
  ChevronRight,
	Building2,
} from 'lucide-react';
import { api } from '@/lib/api';

interface SchoolBranding {
  primary_color: string;
  secondary_color: string;
}

const sidebarMenus: Record<string, any> = {
  academics: {
    label: 'Academics',
    icon: GraduationCap,
    items: [
      { label: 'Classes', href: '/school/academics/classes' },
      { label: 'Subjects', href: '/school/academics/subjects' },
      { label: 'Terms', href: '/school/academics/terms' },
    ],
  },
  students: {
    label: 'Students',
    icon: Users,
    items: [
      { label: 'All Students', href: '/school/students' },
      { label: 'Admissions', href: '/school/students/admissions' },
    ],
  },
  staff: {
    label: 'Staff',
    icon: Users,
    items: [
      { label: 'All Staff', href: '/school/staff' },
    ],
  },
  parents: {
    label: 'Parents',
    icon: Users,
    items: [
      { label: 'All Parents', href: '/school/parents' },
    ],
  },
  finance: {
    label: 'Finance',
    icon: DollarSign,
    items: [
      { label: 'Fee Structures', href: '/school/finance/fee-structures' },
      { label: 'Invoices', href: '/school/finance/invoices' },
      { label: 'Receipts', href: '/school/finance/receipts' },
      { label: 'Reports', href: '/school/finance/reports' },
    ],
  },
	branches: {
    label: 'Branches',
    icon: Building2,
    items: [
      { label: 'All Branches', href: '/school/branches' },
      { label: 'School Settings', href: '/school/settings' },
    ],
  },
  settings: {
    label: 'Settings',
    icon: Settings,
    items: [
      { label: 'Branding', href: '/school/settings?tab=branding' },
      { label: 'School Info', href: '/school/settings?tab=info' },
      { label: 'Security', href: '/school/settings?tab=security' },
    ],
  },
};

export default function SchoolSidebar() {
  const pathname = usePathname();
  const [branding, setBranding] = useState<SchoolBranding | null>(null);

  useEffect(() => {
    const fetchBranding = async () => {
      try {
        const data = await api.get<SchoolBranding>('/api/school/branding');
        setBranding(data);
      } catch (error) {
        console.error('Failed to fetch branding:', error);
      }
    };

    fetchBranding();
  }, []);

  // Determine current section
  const pathParts = pathname.split('/');
  const currentSection = pathParts[2]; // /school/[section]/...
  const currentMenu = sidebarMenus[currentSection];

  // Don't show sidebar on dashboard
  if (!currentMenu || pathname === '/school/home') {
    return null;
  }

  const primaryColor = branding?.primary_color || '#0F1932';
  const secondaryColor = branding?.secondary_color || '#24326B';

  // Get other sections (exclude current)
  const otherSections = Object.entries(sidebarMenus).filter(
    ([key]) => key !== currentSection
  );

  return (
    <aside
      className="w-64 min-h-[calc(100vh-60px)] text-white"
      style={{
        background: `linear-gradient(to bottom, ${primaryColor}, ${secondaryColor})`,
      }}
    >
      <div className="p-4">
        {/* Section Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 px-3 py-2">
            <currentMenu.icon className="w-6 h-6" />
            <span className="text-lg font-semibold">{currentMenu.label}</span>
          </div>
        </div>

        {/* Menu Items */}
        <nav className="space-y-1">
          {currentMenu.items.map((item: any) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href.split('?')[0]);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-base transition-colors ${
                  isActive
                    ? 'bg-white/20 text-white font-medium'
                    : 'text-white/80 hover:bg-white/10'
                }`}
              >
                <div
                  className={`w-1.5 h-1.5 rounded-full ${
                    isActive ? 'bg-white' : 'bg-white/50'
                  }`}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Other Sections */}
        <div className="mt-8 pt-6 border-t border-white/20">
          <p className="text-xs uppercase text-white/60 font-semibold px-3 mb-3">
            Other Sections
          </p>
          <div className="space-y-1">
            {otherSections.slice(0, 5).map(([key, menu]) => {
              const Icon = menu.icon;
              const mainHref = menu.items[0]?.href || `/school/${key}`;

              return (
                <Link
                  key={key}
                  href={mainHref}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-white/80 hover:bg-white/10 transition-colors"
                >
                  <Icon className="w-4 h-4" />
                  <span className="flex-1">{menu.label}</span>
                  <ChevronRight className="w-3 h-3" />
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
}