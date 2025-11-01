'use client';

import { useEffect, useState } from 'react';
import { Plus, Search, Edit, Trash2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { financeService, Account, AccountCategory } from '@/lib/financeService';

export default function ChartOfAccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<AccountCategory[]>([]);
  const [filteredAccounts, setFilteredAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    account_type: 'asset' as Account['account_type'],
    asset_subtype: '',
    liability_subtype: '',
    income_subtype: '',
    expense_subtype: '',
    equity_subtype: '',
    category: '',
    description: '',
    is_active: true,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterAccounts();
  }, [searchTerm, selectedType, accounts]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [accountsData, categoriesData] = await Promise.all([
        financeService.getAccounts(),
        financeService.getAccountCategories(),
      ]);
      setAccounts(accountsData);
      setCategories(categoriesData);
    } catch (error) {
      toast.error('Failed to load accounts');
    } finally {
      setLoading(false);
    }
  };

  const filterAccounts = () => {
    let filtered = accounts;

    // Filter by type
    if (selectedType !== 'all') {
      filtered = filtered.filter((acc) => acc.account_type === selectedType);
    }

    // Filter by search
    if (searchTerm) {
      filtered = filtered.filter(
        (acc) =>
          acc.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
          acc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          acc.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredAccounts(filtered);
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
      account_type: 'asset',
      asset_subtype: '',
      liability_subtype: '',
      income_subtype: '',
      expense_subtype: '',
      equity_subtype: '',
      category: '',
      description: '',
      is_active: true,
    });
    setShowModal(true);
  };

  const handleEdit = (account: Account) => {
    setEditingAccount(account);
    setFormData({
      code: account.code,
      name: account.name,
      account_type: account.account_type,
      asset_subtype: account.asset_subtype || '',
      liability_subtype: account.liability_subtype || '',
      income_subtype: account.income_subtype || '',
      expense_subtype: account.expense_subtype || '',
      equity_subtype: account.equity_subtype || '',
      category: account.category?.toString() || '',
      description: account.description,
      is_active: account.is_active,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.code.trim() || !formData.name.trim()) {
      toast.error('Code and name are required');
      return;
    }

    // Prepare data - only send the relevant subtype
    const submitData: any = {
      code: formData.code,
      name: formData.name,
      account_type: formData.account_type,
      category: formData.category ? parseInt(formData.category) : null,
      description: formData.description,
      is_active: formData.is_active,
    };

    // Add the appropriate subtype based on account type
    if (formData.account_type === 'asset' && formData.asset_subtype) {
      submitData.asset_subtype = formData.asset_subtype;
    } else if (formData.account_type === 'liability' && formData.liability_subtype) {
      submitData.liability_subtype = formData.liability_subtype;
    } else if (formData.account_type === 'income' && formData.income_subtype) {
      submitData.income_subtype = formData.income_subtype;
    } else if (formData.account_type === 'expense' && formData.expense_subtype) {
      submitData.expense_subtype = formData.expense_subtype;
    } else if (formData.account_type === 'equity' && formData.equity_subtype) {
      submitData.equity_subtype = formData.equity_subtype;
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
      fetchData();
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

    if (!window.confirm(`Delete account "${account.name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await financeService.deleteAccount(account.id);
      toast.success('Account deleted successfully');
      fetchData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete account');
    }
  };

  const AccountCard = ({ account }: { account: Account }) => {
    const getTypeColor = () => {
      switch (account.account_type) {
        case 'asset': return 'bg-green-100 text-green-700';
        case 'liability': return 'bg-red-100 text-red-700';
        case 'equity': return 'bg-blue-100 text-blue-700';
        case 'income': return 'bg-purple-100 text-purple-700';
        case 'expense': return 'bg-orange-100 text-orange-700';
        default: return 'bg-gray-100 text-gray-700';
      }
    };

    return (
      <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-lg transition-shadow">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-mono text-gray-500">{account.code}</span>
              <span className={`text-xs font-medium px-2 py-0.5 rounded ${getTypeColor()}`}>
                {account.account_type_display}
              </span>
              {account.is_system && (
                <span className="bg-blue-100 text-blue-700 text-xs font-medium px-2 py-0.5 rounded">
                  System
                </span>
              )}
              {!account.is_active && (
                <span className="bg-red-100 text-red-700 text-xs font-medium px-2 py-0.5 rounded">
                  Inactive
                </span>
              )}
            </div>
            <h3 className="font-semibold text-gray-900">{account.name}</h3>
            {account.subtype_display && (
              <p className="text-sm text-gray-500 mt-1">{account.subtype_display}</p>
            )}
            {account.category_name && (
              <p className="text-xs text-gray-400 mt-1">Category: {account.category_name}</p>
            )}
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold text-gray-900">
              {formatCurrency(account.balance)}
            </p>
          </div>
        </div>

        {account.description && (
          <p className="text-sm text-gray-600 mb-3 line-clamp-2">{account.description}</p>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <span className="text-xs text-gray-400">
            {account.created_by_name || 'System'}
          </span>
          {!account.is_system && (
            <div className="flex gap-2">
              <button
                onClick={() => handleEdit(account)}
                className="p-1.5 rounded hover:bg-gray-100 transition-colors"
              >
                <Edit className="w-4 h-4 text-gray-600" />
              </button>
              <button
                onClick={() => handleDelete(account)}
                className="p-1.5 rounded hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-4 h-4 text-red-600" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-school-primary-blue"></div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Chart of Accounts</h1>
          <p className="text-gray-600 mt-1">Manage your financial accounts</p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 px-4 py-2 bg-school-primary-blue text-white rounded-lg hover:bg-school-primary-violet transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Account
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by code or name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
            />
          </div>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
          >
            <option value="all">All Types</option>
            <option value="asset">Assets</option>
            <option value="liability">Liabilities</option>
            <option value="equity">Equity</option>
            <option value="income">Income</option>
            <option value="expense">Expenses</option>
          </select>
        </div>
      </div>

      {/* Accounts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredAccounts.map((account) => (
          <AccountCard key={account.id} account={account} />
        ))}
      </div>

      {filteredAccounts.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">No accounts found</p>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              {editingAccount ? 'Edit Account' : 'Create Account'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Account Code *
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

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Account Type *
                  </label>
                  <select
                    value={formData.account_type}
                    onChange={(e) => setFormData({
                      ...formData,
                      account_type: e.target.value as Account['account_type'],
                      asset_subtype: '',
                      liability_subtype: '',
                      income_subtype: '',
                      expense_subtype: '',
                      equity_subtype: '',
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                    required
                  >
                    <option value="asset">Asset</option>
                    <option value="liability">Liability</option>
                    <option value="equity">Equity</option>
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Account Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                  placeholder="e.g., Petty Cash"
                  required
                />
              </div>

              {/* Subtype based on account type */}
              {formData.account_type === 'asset' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Asset Subtype *
                  </label>
                  <select
                    value={formData.asset_subtype}
                    onChange={(e) => setFormData({ ...formData, asset_subtype: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                    required
                  >
                    <option value="">Select subtype</option>
                    <option value="current_asset">Current Asset</option>
                    <option value="non_current_asset">Non Current Asset</option>
                    <option value="bank">Bank</option>
                    <option value="cash">Cash</option>
                    <option value="receivable">Receivable</option>
                  </select>
                </div>
              )}

              {formData.account_type === 'liability' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Liability Subtype *
                  </label>
                  <select
                    value={formData.liability_subtype}
                    onChange={(e) => setFormData({ ...formData, liability_subtype: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                    required
                  >
                    <option value="">Select subtype</option>
                    <option value="current_liability">Current Liability</option>
                    <option value="non_current_liability">Non Current Liability</option>
                    <option value="control">Control</option>
                  </select>
                </div>
              )}

              {formData.account_type === 'income' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Income Subtype *
                  </label>
                  <select
                    value={formData.income_subtype}
                    onChange={(e) => setFormData({ ...formData, income_subtype: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                    required
                  >
                    <option value="">Select subtype</option>
                    <option value="operating_revenue">Operating Revenue</option>
                    <option value="non_operating_revenue">Non Operating Revenue</option>
                  </select>
                </div>
              )}

              {formData.account_type === 'expense' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Expense Subtype *
                  </label>
                  <select
                    value={formData.expense_subtype}
                    onChange={(e) => setFormData({ ...formData, expense_subtype: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                    required
                  >
                    <option value="">Select subtype</option>
                    <option value="operating_expense">Operating Expense</option>
                    <option value="non_operating_expense">Non Operating Expense</option>
                  </select>
                </div>
              )}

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

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                  placeholder="Optional description"
                />
              </div>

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
                  {submitting ? 'Saving...' : editingAccount ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}