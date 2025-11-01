'use client';

import { useRouter } from 'next/navigation';
import { BookOpen, Tag, Receipt, Calendar } from 'lucide-react';
import A4Container from '@/components/A4Container';

export default function FinanceSettingsPage() {
  const router = useRouter();

  const settings = [
    {
      title: 'Chart of Accounts',
      description: 'List of financial accounts',
      icon: BookOpen,
      href: '/school/finance/accounts',
    },
    {
      title: 'Categories',
      description: 'Manage Account Categories',
      icon: Tag,
      href: '/school/finance/categories',
    },
    {
      title: 'Taxes / VAT',
      description: 'Manage Value Added Taxes',
      icon: Receipt,
      href: '/school/finance/taxes',
      disabled: true,
    },
    {
      title: 'Reporting Periods',
      description: 'Time covered by financial statements',
      icon: Calendar,
      href: '/school/finance/reporting-periods',
      disabled: true,
    },
  ];

  return (
    <A4Container>
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-gray-900">Finance Settings</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {settings.map((setting) => {
          const Icon = setting.icon;
          
          return (
            <div
              key={setting.href}
              onClick={() => !setting.disabled && router.push(setting.href)}
              className={`bg-white rounded-lg border border-gray-200 p-5 ${
                setting.disabled
                  ? 'opacity-50 cursor-not-allowed'
                  : 'hover:shadow-md cursor-pointer transition-shadow'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-blue-50 rounded-lg">
                  <Icon className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-base font-semibold text-gray-900 mb-1">
                    {setting.title}
                  </h3>
                  <p className="text-sm text-gray-600">{setting.description}</p>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-gray-100">
                <button
                  className="text-sm text-school-primary-blue hover:underline disabled:opacity-50 disabled:no-underline"
                  disabled={setting.disabled}
                >
                  View Details →
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </A4Container>
  );
}