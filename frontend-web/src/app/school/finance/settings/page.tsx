'use client';

import { useEffect, useState } from 'react';
import { Settings, Save } from 'lucide-react';
import { toast } from 'sonner';
import { financeService, BranchFinanceSettings, Currency, Account } from '@/lib/financeService';

export default function FinanceSettingsPage() {
  const [settings, setSettings] = useState<BranchFinanceSettings | null>(null);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    currency: '',
    default_receivable_account: '',
    default_cash_account: '',
    invoice_prefix: '',
    receipt_prefix: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [settingsData, currenciesData, accountsData] = await Promise.all([
        financeService.getFinanceSettings(),
        financeService.getCurrencies(),
        financeService.getAccounts(),
      ]);

      setSettings(settingsData);
      setCurrencies(currenciesData);
      setAccounts(accountsData);

      setFormData({
        currency: settingsData.currency.toString(),
        default_receivable_account: settingsData.default_receivable_account?.toString() || '',
        default_cash_account: settingsData.default_cash_account?.toString() || '',
        invoice_prefix: settingsData.invoice_prefix,
        receipt_prefix: settingsData.receipt_prefix,
      });
    } catch (error: any) {
      if (error.message?.includes('not configured')) {
        toast.error('Finance settings not configured. Please contact administrator.');
      } else {
        toast.error('Failed to load settings');
      }
    } finally {
      setLoading(false);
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
      fetchData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update settings');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-school-primary-blue"></div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="text-center py-12">
        <Settings className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Finance Settings Not Configured
        </h3>
        <p className="text-gray-600">
          Please contact your system administrator to set up finance settings for this branch.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Finance Settings</h1>
        <p className="text-gray-600 mt-1">Configure financial settings for your branch</p>
      </div>

      {/* Settings Form */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Currency Settings */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Currency Settings</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Branch Currency *
                </label>
                <select
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                  required
                >
                  <option value="">Select currency</option>
                  {currencies.map((currency) => (
                    <option key={currency.id} value={currency.id}>
                      {currency.code} - {currency.name} ({currency.symbol})
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Current: {settings.currency_code} ({settings.currency_symbol})
                </p>
              </div>
            </div>
          </div>

          {/* Default Accounts */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Default Accounts</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Default Receivable Account
                </label>
                <select
                  value={formData.default_receivable_account}
                  onChange={(e) => setFormData({ ...formData, default_receivable_account: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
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
                {settings.default_receivable_account_name && (
                  <p className="text-xs text-gray-500 mt-1">
                    Current: {settings.default_receivable_account_name}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Default Cash Account
                </label>
                <select
                  value={formData.default_cash_account}
                  onChange={(e) => setFormData({ ...formData, default_cash_account: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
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
                {settings.default_cash_account_name && (
                  <p className="text-xs text-gray-500 mt-1">
                    Current: {settings.default_cash_account_name}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Invoice & Receipt Prefixes */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Document Prefixes</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Invoice Prefix *
                </label>
                <input
                  type="text"
                  value={formData.invoice_prefix}
                  onChange={(e) => setFormData({ ...formData, invoice_prefix: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                  placeholder="e.g., IN"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Example: {formData.invoice_prefix}-13421
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Receipt Prefix *
                </label>
                <input
                  type="text"
                  value={formData.receipt_prefix}
                  onChange={(e) => setFormData({ ...formData, receipt_prefix: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                  placeholder="e.g., RC"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Example: {formData.receipt_prefix}-16119
                </p>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end pt-4 border-t border-gray-200">
            <button
              type="submit"
              className="flex items-center gap-2 px-6 py-2 bg-school-primary-blue text-white rounded-lg hover:bg-school-primary-violet transition-colors disabled:opacity-50"
              disabled={submitting}
            >
              <Save className="w-5 h-5" />
              {submitting ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>

      {/* Info Box */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-blue-900 mb-2">Important Information</h3>
        <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
          <li>Currency changes will affect all new transactions</li>
          <li>Default accounts are used for automatic transaction entries</li>
          <li>Document prefixes help organize invoices and receipts</li>
        </ul>
      </div>
    </div>
  );
}