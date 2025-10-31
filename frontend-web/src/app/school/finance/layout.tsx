'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { 
  Building2, 
  Receipt, 
  Wallet, 
  CreditCard,
  TrendingUp,
  FileText,
  Settings,
  ChevronRight
} from 'lucide-react';

const financeNavItems = [
  {
    title: 'Fee Structures',
    href: '/finance/fee-structures',
    icon: Building2,
    disabled: true, // Phase 2
  },
  {
    title: 'Invoices',
    href: '/finance/invoices',
    icon: Receipt,
    disabled: true, // Phase 3
  },
  {
    title: 'Receipts',
    href: '/finance/receipts',
    icon: Wallet,
    disabled: true, // Phase 4
  },
  {
    title: 'Chart of Accounts',
    href: '/finance/accounts',
    icon: FileText,
    disabled: false, // Phase 1 ✅
  },
  {
    title: 'Categories',
    href: '/finance/categories',
    icon: TrendingUp,
    disabled: false, // Phase 1 ✅
  },
  {
    title: 'Payment Methods',
    href: '/finance/payment-methods',
    icon: CreditCard,
    disabled: false, // Phase 1 ✅
  },
  {
    title: 'Finance Settings',
    href: '/finance/settings',
    icon: Settings,
    disabled: false, // Phase 1 ✅
  },
];

export default function FinanceLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex h-[calc(100vh-64px)]">
      {/* Sidebar */}
      <aside className="w-64 border-r border-gray-200 bg-white overflow-y-auto">
        <div className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Finance</h2>
          <nav className="space-y-1">
            {financeNavItems.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.disabled ? '#' : item.href}
                  className={`
                    flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors
                    ${isActive 
                      ? 'bg-school-primary-blue text-white' 
                      : item.disabled
                        ? 'text-gray-400 cursor-not-allowed'
                        : 'text-gray-700 hover:bg-gray-100'
                    }
                  `}
                  onClick={(e) => item.disabled && e.preventDefault()}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5" />
                    <span>{item.title}</span>
                  </div>
                  {!item.disabled && <ChevronRight className="w-4 h-4" />}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-school-primary-brandtint100">
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  );
}