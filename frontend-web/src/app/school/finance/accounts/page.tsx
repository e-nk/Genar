'use client';

import { useEffect, useState } from 'react';
import { Plus, Search, Eye, EyeOff, Edit2, Trash2, MoreVertical, ChevronRight, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { financeService, Account, AccountCategory, AccountType } from '@/lib/financeService';
import A4Container from '@/components/A4Container';
import { useConfirm } from '@/components/ui/confirm-dialog';

type TabType = 'asset' | 'income' | 'expense' | 'liability' | 'equity';

export default function ChartOfAccountsPage() {
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState<TabType>('asset');
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [parentAccounts, setParentAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<AccountCategory[]>([]);
  const [accountTypes, setAccountTypes] = useState<AccountType[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [expandedAccounts, setExpandedAccounts] = useState<Set<number>>(new Set());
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

  useEffect(() => {
    if (showModal) {
      fetchAccountTypes();
    }
  }, [showModal, formData.account_type]);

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

  const fetchAccountTypes = async () => {
    try {
      const data = await financeService.getAccountTypes({
        category: formData.account_type,
        is_active: true,
      });
      setAccountTypes(data);
    } catch (error) {
      console.error('Failed to load account types');
    }
  };

  const formatCurrency = (amount: string) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
    }).format(parseFloat(amount));
  };

  const toggleExpand = (accountId: number) => {
    const newExpanded = new Set(expandedAccounts);
    if (newExpanded.has(accountId)) {
      newExpanded.delete(accountId);
    } else {
      newExpanded.add(accountId);
    }
    setExpandedAccounts(newExpanded);
  };

  // Organize accounts into hierarchy
  const organizeHierarchy = () => {
    const parentAccounts = accounts.filter((acc) => !acc.parent);
    const childAccounts = accounts.filter((acc) => acc.parent);

    return parentAccounts.map((parent) => ({
      ...parent,
      children: childAccounts.filter((child) => child.parent === parent.id),
    }));
  };

  const hierarchicalAccounts = organizeHierarchy();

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
    
    setFormData({
      code: account.code,
      name: account.name,
      account_type: account.account_type,
      parent: account.parent?.toString() || '',
      subtype: account.account_subtype?.toString() || '',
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
      toast.error('Account type is required');
      return;
    }

    const submitData: any = {
      code: formData.code,
      name: formData.name,
      account_type: formData.account_type,
      account_subtype: parseInt(formData.subtype),
      parent: formData.parent ? parseInt(formData.parent) : null,
      category: formData.category ? parseInt(formData.category) : null,
      description: formData.description,
      is_active: formData.is_active,
    };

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

    const confirmed = await confirm({
      title: 'Delete Account',
      message: `Delete account "${account.name}"? This action cannot be undone.`,
      confirmText: 'Delete',
      variant: 'danger',
    });

    if (!confirmed) {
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
    { key: 'asset' as TabType, label: 'Assets' },
    { key: 'income' as TabType, label: 'Incomes' },
    { key: 'expense' as TabType, label: 'Expenses' },
    { key: 'liability' as TabType, label: 'Liabilities' },
    { key: 'equity' as TabType, label: 'Equity' },
  ];

  const AccountRow = ({ account, isChild = false }: { account: Account & { children?: Account[] }; isChild?: boolean }) => {
    const hasChildren = (account.children && account.children.length > 0) || account.children_count > 0;
    const isExpanded = expandedAccounts.has(account.id);

    return (
      <>
        <tr className="hover:bg-gray-50">
          <td className="px-4 py-2.5 whitespace-nowrap">
            <div className="flex items-center gap-1">
              {isChild && <div className="w-4"></div>}
              {hasChildren && (
                <button
                  onClick={() => toggleExpand(account.id)}
                  className="p-0.5 hover:bg-gray-200 rounded"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-gray-600" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-gray-600" />
                  )}
                </button>
              )}
              {!hasChildren && <div className="w-5"></div>}
              <span className={`font-medium text-gray-900 ${isChild ? 'text-sm' : ''}`}>
                {account.code}
              </span>
            </div>
          </td>
          <td className="px-4 py-2.5">
            <div className={isChild ? 'pl-6' : ''}>
              <div className="font-medium text-gray-900">{account.name}</div>
              {hasChildren && (
                <div className="text-xs text-blue-600 mt-0.5">
                  {account.children?.length || account.children_count} sub-account(s)
                </div>
              )}
            </div>
          </td>
          <td className="px-4 py-2.5 whitespace-nowrap text-gray-700">
            {account.subtype_display || account.account_type_display}
          </td>
          <td className="px-4 py-2.5 whitespace-nowrap text-gray-700">
            {account.category_name || '-'}
          </td>
          <td className="px-4 py-2.5 whitespace-nowrap">
            <div className="flex items-center gap-1.5">
              {account.is_active ? (
                <>
                  <Eye className="w-3.5 h-3.5 text-green-600" />
                  <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-green-100 text-green-800">
                    Active
                  </span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-red-600" />
                  <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-red-100 text-red-800">
                    Inactive
                  </span>
                </>
              )}
            </div>
          </td>
          <td className="px-4 py-2.5 whitespace-nowrap text-right font-medium text-gray-900">
            {formatCurrency(account.balance)}
          </td>
          <td className="px-4 py-2.5 whitespace-nowrap text-center">
            <div className="flex items-center justify-center gap-1">
              <button className="p-1 text-gray-600 hover:text-school-primary-blue rounded hover:bg-gray-100">
                <MoreVertical className="w-4 h-4" />
              </button>
              {!account.is_system && (
                <>
                  <button
                    onClick={() => handleEdit(account)}
                    className="p-1 text-gray-600 hover:text-school-primary-blue rounded hover:bg-gray-100"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(account)}
                    className="p-1 text-gray-600 hover:text-red-600 rounded hover:bg-gray-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              {account.is_system && (
                <span className="text-xs text-gray-500 ml-1">System</span>
              )}
            </div>
          </td>
        </tr>

        {/* Render children if expanded */}
        {hasChildren && isExpanded && account.children?.map((child) => (
          <AccountRow key={child.id} account={child} isChild={true} />
        ))}
      </>
    );
  };

  if (loading && accounts.length === 0) {
    return (
      <A4Container>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-blue"></div>
        </div>
      </A4Container>
    );
  }

  return (
    <A4Container>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
          <h1 className="text-xl font-semibold text-gray-900">Chart of Accounts</h1>
          <div className="flex gap-2">
            <button
              onClick={handleCreate}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-school-primary-blue text-white text-sm rounded hover:bg-school-primary-violet transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Account
            </button>
            <button className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 text-gray-700 text-sm rounded hover:bg-gray-50 transition-colors">
              Actions
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.key
                  ? 'border-school-primary-blue text-school-primary-blue'
                  : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
          <div className="relative max-w-xs">
            <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search accounts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Code
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Balance
                </th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {hierarchicalAccounts.map((account) => (
                <AccountRow key={account.id} account={account} />
              ))}
            </tbody>
          </table>
        </div>

        {accounts.length === 0 && (
          <div className="text-center py-8">
            <p className="text-sm text-gray-500">No accounts found</p>
          </div>
        )}
      </div>

      {/* Modal - Same as before but with updated Account Type field */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          ></div>
          
          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[85vh] overflow-y-auto">
            <div className="sticky top-0 bg-school-primary-blue text-white px-4 py-3 flex items-center justify-between rounded-t-lg">
              <h2 className="text-base font-semibold">
                {editingAccount ? 'Edit Account' : `${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Account`}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-white/80 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Subaccount of
                </label>
                <select
                  value={formData.parent}
                  onChange={(e) => setFormData({ ...formData, parent: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                >
                  <option value="">None</option>
                  {parentAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.code} {acc.name} ({acc.subtype_display || acc.account_type_display})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Account Type *
                </label>
                <select
                  value={formData.subtype}
                  onChange={(e) => setFormData({ ...formData, subtype: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  required
                >
                  <option value="">Select account type</option>
                  {accountTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </select>
                {accountTypes.length === 0 && (
                  <p className="text-xs text-red-600 mt-1">
                    No account types found. Please create account types first.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Code *
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Category
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                >
                  <option value="">No category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-3.5 h-3.5 text-school-primary-blue focus:ring-school-primary-blue border-gray-300 rounded"
                />
                <label htmlFor="is_active" className="text-xs font-medium text-gray-700">
                  Active
                </label>
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-3 py-1.5 text-sm bg-school-primary-blue text-white rounded hover:bg-school-primary-violet transition-colors disabled:opacity-50"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </A4Container>
  );
}