'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, Tag, Receipt, Calendar, Settings, Save, List } from 'lucide-react';
import { toast } from 'sonner';
import { financeService, BranchFinanceSettings, Currency, Account } from '@/lib/financeService';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';

interface AcademicYear {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
}

export default function FinanceSettingsPage() {
  const router = useRouter();
  const [showEditModal, setShowEditModal] = useState(false);
  const [settings, setSettings] = useState<BranchFinanceSettings | null>(null);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    currency: '',
    current_academic_year: '',
    default_receivable_account: '',
    default_cash_account: '',
    invoice_prefix: '',
    receipt_prefix: '',
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const data = await financeService.getFinanceSettings();
      setSettings(data);
      setFormData({
        currency: data.currency.toString(),
        current_academic_year: data.current_academic_year?.toString() || '',
        default_receivable_account: data.default_receivable_account?.toString() || '',
        default_cash_account: data.default_cash_account?.toString() || '',
        invoice_prefix: data.invoice_prefix,
        receipt_prefix: data.receipt_prefix,
      });
    } catch (error: any) {
      if (!error.message?.includes('not configured')) {
        toast.error('Failed to load settings');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchEditData = async () => {
    try {
      const [currenciesData, accountsData, academicYearsData] = await Promise.all([
        financeService.getCurrencies(),
        financeService.getAccounts(),
        api.get<{ academic_years: AcademicYear[] }>('/api/school/academics/academic-years'),
      ]);
      setCurrencies(currenciesData);
      setAccounts(accountsData);
      setAcademicYears(academicYearsData.academic_years);
      setShowEditModal(true);
    } catch (error) {
      toast.error('Failed to load edit data');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!settings) {
      toast.error('No settings to update');
      return;
    }

    if (!formData.currency || !formData.invoice_prefix || !formData.receipt_prefix) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      setSubmitting(true);
      const updateData = {
        currency: parseInt(formData.currency),
        current_academic_year: formData.current_academic_year ? parseInt(formData.current_academic_year) : undefined,
        default_receivable_account: formData.default_receivable_account
          ? parseInt(formData.default_receivable_account)
          : undefined,
        default_cash_account: formData.default_cash_account
          ? parseInt(formData.default_cash_account)
          : undefined,
        invoice_prefix: formData.invoice_prefix,
        receipt_prefix: formData.receipt_prefix,
      };

      await financeService.updateFinanceSettings(settings.id, updateData);
      toast.success('Settings updated successfully');
      setShowEditModal(false);
      fetchSettings();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update settings');
    } finally {
      setSubmitting(false);
    }
  };

  const settingsMenu = [
    {
      title: 'Chart of Accounts',
      description: 'List of financial accounts',
      icon: BookOpen,
      href: '/school/finance/accounts',
    },
    {
      title: 'Account Types',
      description: 'Manage account subtypes',
      icon: List,
      href: '/school/finance/account-types',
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
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Finance Settings</h1>
        {settings && (
          <button
            onClick={fetchEditData}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-school-primary-blue text-white text-sm rounded hover:bg-school-primary-violet transition-colors"
          >
            <Settings className="w-4 h-4" />
            Edit Settings
          </button>
        )}
      </div>

      {/* Current Settings Display */}
      {settings && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <h2 className="text-base font-semibold text-gray-900 mb-3">Current Configuration</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Currency:</span>
              <span className="ml-2 font-medium text-gray-900">
                {settings.currency_code} ({settings.currency_symbol})
              </span>
            </div>
            <div>
              <span className="text-gray-600">Current Academic Year:</span>
              <span className="ml-2 font-medium text-gray-900">
                {settings.current_academic_year_name || 'Not set'}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Invoice Prefix:</span>
              <span className="ml-2 font-medium text-gray-900">{settings.invoice_prefix}</span>
            </div>
            <div>
              <span className="text-gray-600">Receipt Prefix:</span>
              <span className="ml-2 font-medium text-gray-900">{settings.receipt_prefix}</span>
            </div>
            <div>
              <span className="text-gray-600">Default Receivable Account:</span>
              <span className="ml-2 font-medium text-gray-900">
                {settings.default_receivable_account_name || 'Not set'}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Default Cash Account:</span>
              <span className="ml-2 font-medium text-gray-900">
                {settings.default_cash_account_name || 'Not set'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Settings Menu Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {settingsMenu.map((item) => {
          const Icon = item.icon;
          
          return (
            <div
              key={item.href}
              onClick={() => !item.disabled && router.push(item.href)}
              className={`bg-white rounded-lg border border-gray-200 p-5 ${
                item.disabled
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
                    {item.title}
                  </h3>
                  <p className="text-sm text-gray-600">{item.description}</p>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-gray-100">
                <button
                  className="text-sm text-school-primary-blue hover:underline disabled:opacity-50 disabled:no-underline"
                  disabled={item.disabled}
                >
                  View Details →
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Settings Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowEditModal(false)}
          ></div>
          
          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[85vh] overflow-y-auto">
            <div className="sticky top-0 bg-school-primary-blue text-white px-4 py-3 flex items-center justify-between rounded-t-lg">
              <h2 className="text-base font-semibold">Edit Finance Settings</h2>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-white/80 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              {/* Currency & Academic Year Settings */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">General Settings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Branch Currency *
                    </label>
                    <select
                      value={formData.currency}
                      onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                      required
                    >
                      <option value="">Select currency</option>
                      {currencies.map((currency) => (
                        <option key={currency.id} value={currency.id}>
                          {currency.code} - {currency.name} ({currency.symbol})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Current Academic Year
                    </label>
                    <select
                      value={formData.current_academic_year}
                      onChange={(e) => setFormData({ ...formData, current_academic_year: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                    >
                      <option value="">Select academic year</option>
                      {academicYears.map((year) => (
                        <option key={year.id} value={year.id}>
                          {year.name} {year.is_current && '(Current)'}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-gray-500 mt-1">
                      Used for new fee structures. Leave blank to auto-select current year.
                    </p>
                  </div>
                </div>
              </div>

              {/* Default Accounts */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Default Accounts</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Default Receivable Account
                    </label>
                    <select
                      value={formData.default_receivable_account}
                      onChange={(e) => setFormData({ ...formData, default_receivable_account: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                    >
                      <option value="">No default account</option>
                      {accounts
                        .filter((acc) => acc.account_type === 'asset')
                        .map((account) => (
                          <option key={account.id} value={account.id}>
                            {account.code} - {account.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Default Cash Account
                    </label>
                    <select
                      value={formData.default_cash_account}
                      onChange={(e) => setFormData({ ...formData, default_cash_account: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                    >
                      <option value="">No default account</option>
                      {accounts
                        .filter((acc) => acc.account_type === 'asset')
                        .map((account) => (
                          <option key={account.id} value={account.id}>
                            {account.code} - {account.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Document Prefixes */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Document Prefixes</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Invoice Prefix *
                    </label>
                    <input
                      type="text"
                      value={formData.invoice_prefix}
                      onChange={(e) => setFormData({ ...formData, invoice_prefix: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                      placeholder="e.g., IN"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Example: {formData.invoice_prefix || 'IN'}-13421
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Receipt Prefix *
                    </label>
                    <input
                      type="text"
                      value={formData.receipt_prefix}
                      onChange={(e) => setFormData({ ...formData, receipt_prefix: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                      placeholder="e.g., RC"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Example: {formData.receipt_prefix || 'RC'}-16119
                    </p>
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-sm bg-school-primary-blue text-white rounded hover:bg-school-primary-violet transition-colors disabled:opacity-50"
                  disabled={submitting}
                >
                  <Save className="w-4 h-4" />
                  {submitting ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </A4Container>
  );
}