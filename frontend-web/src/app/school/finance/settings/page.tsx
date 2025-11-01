'use client';

import { useRouter } from 'next/navigation';
import { BookOpen, Tag, Settings as SettingsIcon, Calendar } from 'lucide-react';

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
      icon: SettingsIcon,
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
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Finance Settings</h1>
      </div>

      {/* Settings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {settings.map((setting) => {
          const Icon = setting.icon;
          
          return (
            <div
              key={setting.href}
              onClick={() => !setting.disabled && router.push(setting.href)}
              className={`bg-white rounded-lg border border-gray-200 p-6 ${
                setting.disabled
                  ? 'opacity-50 cursor-not-allowed'
                  : 'hover:shadow-lg cursor-pointer transition-shadow'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Icon className="w-6 h-6 text-blue-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">
                    {setting.title}
                  </h3>
                  <p className="text-sm text-gray-600">{setting.description}</p>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-200">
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
    </div>
  );
}