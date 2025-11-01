'use client';

import { useEffect, useState } from 'react';
import { Plus, Search, Eye, FileText, Download, Edit, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { financeService, Account, AccountCategory } from '@/lib/financeService';

type TabType = 'asset' | 'income' | 'expense' | 'liability' | 'equity';

export default function ChartOfAccountsPage() {
  const [activeTab, setActiveTab] = useState<TabType>('asset');
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [parentAccounts, setParentAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<AccountCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    account_type: 'asset' as Account['account_type'],
    parent: '',
    subtype: '',
    category: '',
    description: '',
    is_active: true,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [activeTab, searchTerm]);

  const fetchCategories = async () => {
    try {
      const data = await financeService.getAccountCategories();
      setCategories(data);
    } catch (error) {
      console.error('Failed to load categories');
    }
  };

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const data = await financeService.getAccounts({
        account_type: activeTab,
        search: searchTerm || undefined,
      });
      setAccounts(data);
    } catch (error) {
      toast.error('Failed to load accounts');
    } finally {
      setLoading(false);
    }
  };

  const fetchParentAccounts = async (accountType: string) => {
    try {
      const data = await financeService.getParentAccounts(accountType);
      setParentAccounts(data);
    } catch (error) {
      console.error('Failed to load parent accounts');
    }
  };

  const formatCurrency = (amount: string) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
    }).format(parseFloat(amount));
  };

  const handleCreate = () => {
    setEditingAccount(null);
    setFormData({
      code: '',
      name: '',
      account_type: activeTab,
      parent: '',
      subtype: '',
      category: '',
      description: '',
      is_active: true,
    });
    fetchParentAccounts(activeTab);
    setShowModal(true);
  };

  const handleEdit = (account: Account) => {
    setEditingAccount(account);
    
    // Get the subtype based on account type
    let subtype = '';
    if (account.account_type === 'asset') subtype = account.asset_subtype || '';
    else if (account.account_type === 'liability') subtype = account.liability_subtype || '';
    else if (account.account_type === 'income') subtype = account.income_subtype || '';
    else if (account.account_type === 'expense') subtype = account.expense_subtype || '';
    else if (account.account_type === 'equity') subtype = account.equity_subtype || '';

    setFormData({
      code: account.code,
      name: account.name,
      account_type: account.account_type,
      parent: account.parent?.toString() || '',
      subtype: subtype,
      category: account.category?.toString() || '',
      description: account.description,
      is_active: account.is_active,
    });
    fetchParentAccounts(account.account_type);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.code.trim() || !formData.name.trim()) {
      toast.error('Code and name are required');
      return;
    }

    if (!formData.subtype) {
      toast.error('Account subtype is required');
      return;
    }

    // Prepare data - only send the relevant subtype
    const submitData: any = {
      code: formData.code,
      name: formData.name,
      account_type: formData.account_type,
      parent: formData.parent ? parseInt(formData.parent) : null,
      category: formData.category ? parseInt(formData.category) : null,
      description: formData.description,
      is_active: formData.is_active,
    };

    // Add the appropriate subtype based on account type
    if (formData.account_type === 'asset') {
      submitData.asset_subtype = formData.subtype;
    } else if (formData.account_type === 'liability') {
      submitData.liability_subtype = formData.subtype;
    } else if (formData.account_type === 'income') {
      submitData.income_subtype = formData.subtype;
    } else if (formData.account_type === 'expense') {
      submitData.expense_subtype = formData.subtype;
    } else if (formData.account_type === 'equity') {
      submitData.equity_subtype = formData.subtype;
    }

    try {
      setSubmitting(true);
      if (editingAccount) {
        await financeService.updateAccount(editingAccount.id, submitData);
        toast.success('Account updated successfully');
      } else {
        await financeService.createAccount(submitData);
        toast.success('Account created successfully');
      }
      setShowModal(false);
      fetchAccounts();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save account');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (account: Account) => {
    if (account.is_system) {
      toast.error('Cannot delete system accounts');
      return;
    }

    if (account.children_count > 0) {
      toast.error(`Cannot delete account with ${account.children_count} sub-accounts`);
      return;
    }

    if (!window.confirm(`Delete account "${account.name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await financeService.deleteAccount(account.id);
      toast.success('Account deleted successfully');
      fetchAccounts();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete account');
    }
  };

  const tabs = [
    { key: 'asset' as TabType, label: 'Assets', icon: '📊' },
    { key: 'income' as TabType, label: 'Incomes', icon: '📈' },
    { key: 'expense' as TabType, label: 'Expenses', icon: '📉' },
    { key: 'liability' as TabType, label: 'Liabilities', icon: '📋' },
    { key: 'equity' as TabType, label: 'Equity', icon: '💰' },
  ];

  // Get subtype choices based on account type
  const getSubtypeChoices = () => {
    if (!accounts.length) return [];
    const sampleAccount = accounts[0];
    
    if (formData.account_type === 'asset') return sampleAccount.asset_subtype_choices;
    if (formData.account_type === 'liability') return sampleAccount.liability_subtype_choices;
    if (formData.account_type === 'income') return sampleAccount.income_subtype_choices;
    if (formData.account_type === 'expense') return sampleAccount.expense_subtype_choices;
    if (formData.account_type === 'equity') return sampleAccount.equity_subtype_choices;
    
    return [];
  };

  if (loading && accounts.length === 0) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-school-primary-blue"></div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900">Chart of Accounts</h1>
        <div className="flex gap-3">
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 px-4 py-2 bg-school-primary-blue text-white rounded-lg hover:bg-school-primary-violet transition-colors"
          >
            <Plus className="w-5 h-5" />
            Add Account
          </button>
          <button className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
            Actions
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 px-6">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${
              activeTab === tab.key
                ? 'border-school-primary-blue text-school-primary-blue font-medium'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <span>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="p-6 border-b border-gray-200">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search accounts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Code
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Category
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Balance
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {accounts.map((account) => (
              <tr key={account.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {account.code}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900">
                  <div>
                    <div className="font-medium">{account.name}</div>
                    {account.parent_name && (
                      <div className="text-xs text-gray-500">
                        Sub-account of: {account.parent_code} {account.parent_name}
                      </div>
                    )}
                    {account.children_count > 0 && (
                      <div className="text-xs text-blue-600">
                        {account.children_count} sub-account(s)
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {account.subtype_display || account.account_type_display}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {account.category_name || '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-gray-400" />
                    {account.is_active ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        Inactive
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right font-medium">
                  {formatCurrency(account.balance)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <div className="relative inline-block text-left">
                    <button className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-700 bg-white hover:bg-gray-50">
                      Actions
                    </button>
                    {/* Dropdown would go here - simplified for now */}
                  </div>
                  {!account.is_system && (
                    <div className="flex items-center justify-center gap-2 mt-2">
                      <button
                        onClick={() => handleEdit(account)}
                        className="p-1 text-gray-600 hover:text-school-primary-blue"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(account)}
                        className="p-1 text-gray-600 hover:text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                  {account.is_system && (
                    <span className="text-xs text-gray-500 block mt-2">System</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {accounts.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">No accounts found</p>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-school-primary-blue">
                {editingAccount ? 'Edit Account' : `${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Account`}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                  required
                />
              </div>

              {/* Sub-account of */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Subaccount of
                </label>
                <select
                  value={formData.parent}
                  onChange={(e) => setFormData({ ...formData, parent: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                >
                  <option value="">None</option>
                  {parentAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.code} {acc.name} ({acc.subtype_display || acc.account_type_display})
                    </option>
                  ))}
                </select>
              </div>

              {/* Account Type (Subtype) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Account Type *
                </label>
                <select
                  value={formData.subtype}
                  onChange={(e) => setFormData({ ...formData, subtype: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                  required
                >
                  <option value="">Select</option>
                  {getSubtypeChoices().map((choice) => (
                    <option key={choice.value} value={choice.value}>
                      {choice.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Code */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Code *
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                  placeholder="e.g., 3001"
                  required
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                >
                  <option value="">No category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                />
              </div>

              {/* Checkboxes */}
              <div className="flex gap-6">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 text-school-primary-blue focus:ring-school-primary-blue border-gray-300 rounded"
                  />
                  <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
                    Active
                  </label>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-school-primary-blue text-white rounded-lg hover:bg-school-primary-violet transition-colors disabled:opacity-50"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}