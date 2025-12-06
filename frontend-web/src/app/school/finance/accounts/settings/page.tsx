'use client';

import { useEffect, useState } from 'react';
import { Settings, DollarSign, Building2, Calendar, Save, X } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

interface FinanceSettings {
  id?: number;
  currency_code: string;
  currency_symbol: string;
  fiscal_year_start_month: number;
  invoice_prefix: string;
  receipt_prefix: string;
  invoice_terms: string;
  late_fee_percentage: string;
  late_fee_grace_days: number;
  auto_generate_invoice_numbers: boolean;
  auto_generate_receipt_numbers: boolean;
}

const months = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

export default function FinanceSettingsPage() {
  const [settings, setSettings] = useState<FinanceSettings>({
    currency_code: 'KES',
    currency_symbol: 'KSh',
    fiscal_year_start_month: 1,
    invoice_prefix: 'INV',
    receipt_prefix: 'RCT',
    invoice_terms: '',
    late_fee_percentage: '0.00',
    late_fee_grace_days: 0,
    auto_generate_invoice_numbers: true,
    auto_generate_receipt_numbers: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const data = await api.get<FinanceSettings[]>('/api/school/finance/settings/');
      if (data && data.length > 0) {
        setSettings(data[0]);
      }
    } catch (error) {
      // Settings might not exist yet, use defaults
      console.log('No existing settings, using defaults');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSaving(true);
      if (settings.id) {
        await api.patch(`/api/school/finance/settings/${settings.id}/`, settings);
      } else {
        const newSettings = await api.post<FinanceSettings>('/api/school/finance/settings/', settings);
        setSettings(newSettings);
      }
      toast.success('Settings saved successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        {/* Page Header */}
        <div className="bg-[#D0E76A] rounded-lg border border-gray-200 py-3 px-6">
          <h1 className="text-xl font-bold text-gray-900">Finance Settings</h1>
        </div>
        <div className="flex items-center justify-center h-96 bg-white rounded-lg border border-gray-200">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-navy"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-[#D0E76A] rounded-lg border border-gray-200 py-3 px-6">
        <h1 className="text-xl font-bold text-gray-900">Finance Settings</h1>
      </div>

      {/* Settings Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Currency Settings */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-5 py-4 border-b border-gray-200 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-gray-600" />
            <h2 className="font-semibold text-gray-900">Currency Settings</h2>
          </div>
          <div className="p-5 grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Currency Code
              </label>
              <input
                type="text"
                value={settings.currency_code}
                onChange={(e) => setSettings({ ...settings, currency_code: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                placeholder="KES"
                maxLength={3}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Currency Symbol
              </label>
              <input
                type="text"
                value={settings.currency_symbol}
                onChange={(e) => setSettings({ ...settings, currency_symbol: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                placeholder="KSh"
              />
            </div>
          </div>
        </div>

        {/* Fiscal Year Settings */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-5 py-4 border-b border-gray-200 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-gray-600" />
            <h2 className="font-semibold text-gray-900">Fiscal Year Settings</h2>
          </div>
          <div className="p-5">
            <div className="max-w-xs">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Fiscal Year Start Month
              </label>
              <select
                value={settings.fiscal_year_start_month}
                onChange={(e) => setSettings({ ...settings, fiscal_year_start_month: parseInt(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy bg-white"
              >
                {months.map((month) => (
                  <option key={month.value} value={month.value}>
                    {month.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Document Settings */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-5 py-4 border-b border-gray-200 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-gray-600" />
            <h2 className="font-semibold text-gray-900">Document Settings</h2>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Invoice Prefix
                </label>
                <input
                  type="text"
                  value={settings.invoice_prefix}
                  onChange={(e) => setSettings({ ...settings, invoice_prefix: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  placeholder="INV"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Receipt Prefix
                </label>
                <input
                  type="text"
                  value={settings.receipt_prefix}
                  onChange={(e) => setSettings({ ...settings, receipt_prefix: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  placeholder="RCT"
                />
              </div>
            </div>

            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.auto_generate_invoice_numbers}
                  onChange={(e) => setSettings({ ...settings, auto_generate_invoice_numbers: e.target.checked })}
                  className="w-4 h-4 text-school-primary-navy focus:ring-school-primary-navy border-gray-300 rounded"
                />
                <span className="text-sm text-gray-700">Auto-generate invoice numbers</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.auto_generate_receipt_numbers}
                  onChange={(e) => setSettings({ ...settings, auto_generate_receipt_numbers: e.target.checked })}
                  className="w-4 h-4 text-school-primary-navy focus:ring-school-primary-navy border-gray-300 rounded"
                />
                <span className="text-sm text-gray-700">Auto-generate receipt numbers</span>
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Default Invoice Terms
              </label>
              <textarea
                value={settings.invoice_terms}
                onChange={(e) => setSettings({ ...settings, invoice_terms: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy resize-none"
                placeholder="Enter default terms and conditions for invoices..."
              />
            </div>
          </div>
        </div>

        {/* Late Fee Settings */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-5 py-4 border-b border-gray-200 flex items-center gap-2">
            <Settings className="w-5 h-5 text-gray-600" />
            <h2 className="font-semibold text-gray-900">Late Fee Settings</h2>
          </div>
          <div className="p-5 grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Late Fee Percentage (%)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={settings.late_fee_percentage}
                onChange={(e) => setSettings({ ...settings, late_fee_percentage: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Grace Period (Days)
              </label>
              <input
                type="number"
                min="0"
                value={settings.late_fee_grace_days}
                onChange={(e) => setSettings({ ...settings, late_fee_grace_days: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                placeholder="0"
              />
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
