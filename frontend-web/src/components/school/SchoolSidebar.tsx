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
      { label: 'Promotions', href: '/school/students/promotions' },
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
            const isActive = pathname === item.href;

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
      </div>
    </aside>
  );
}