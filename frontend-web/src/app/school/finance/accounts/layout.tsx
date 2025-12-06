'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  BookOpen,
  FolderTree,
  Receipt,
  Calendar,
  CreditCard,
  Settings,
} from 'lucide-react';

export default function FinanceSettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const isActive = (path: string) => {
    if (path === '/school/finance/accounts') {
      return pathname === path;
    }
    return pathname.startsWith(path);
  };

  const menuItems = [
    {
      href: '/school/finance/accounts',
      icon: BookOpen,
      label: 'Chart of Accounts',
    },
    {
      href: '/school/finance/accounts/categories',
      icon: FolderTree,
      label: 'Categories',
    },
    {
      href: '/school/finance/accounts/taxes',
      icon: Receipt,
      label: 'Taxes',
    },
    {
      href: '/school/finance/accounts/reporting-periods',
      icon: Calendar,
      label: 'Reporting Periods',
    },
    {
      href: '/school/finance/accounts/subscription',
      icon: CreditCard,
      label: 'Subscription Settings',
    },
    {
      href: '/school/finance/accounts/settings',
      icon: Settings,
      label: 'General Settings',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex gap-6 p-6">
      {/* Left Sidebar - Finance Settings Menu */}
      <div className="w-64 flex-shrink-0">
        <div className="sticky top-6 bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="bg-[#D0E76A] px-4 py-3">
            <h3 className="text-sm font-semibold text-gray-900">Finance Settings</h3>
          </div>
          <div className="p-3">
            <div className="space-y-1">
              {menuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left rounded-lg transition-colors ${
                      isActive(item.href)
                        ? 'bg-[#D0E76A] text-gray-900 font-medium'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-sm">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        {children}
      </div>
    </div>
  );
}
