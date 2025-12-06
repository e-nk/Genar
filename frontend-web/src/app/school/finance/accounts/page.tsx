'use client';

import { useEffect, useState, useRef } from 'react';
import {
  Plus,
  Eye,
  EyeOff,
  ChevronRight,
  ChevronDown,
  X,
  Landmark,
  FilePlus,
  FileMinus,
  ClipboardList,
  ClipboardCheck,
  ArrowRightLeft,
  FileText,
  Download,
  Pencil,
  Trash2,
  ChevronDownIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { financeService, Account, AccountCategory, AccountType } from '@/lib/financeService';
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
  const [showModal, setShowModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [expandedAccounts, setExpandedAccounts] = useState<Set<number>>(new Set());
  const [openDropdown, setOpenDropdown] = useState<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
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
  }, [activeTab]);

  useEffect(() => {
    if (showModal) {
      fetchAccountTypes();
    }
  }, [showModal, formData.account_type]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
    setOpenDropdown(null);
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
    setOpenDropdown(null);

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
    { key: 'asset' as TabType, label: 'Assets', icon: Landmark },
    { key: 'income' as TabType, label: 'Incomes', icon: FilePlus },
    { key: 'expense' as TabType, label: 'Expenses', icon: FileMinus },
    { key: 'liability' as TabType, label: 'Liabilities', icon: ClipboardList },
    { key: 'equity' as TabType, label: 'Equity', icon: ClipboardCheck },
  ];

  const AccountRow = ({ account, isChild = false }: { account: Account & { children?: Account[] }; isChild?: boolean }) => {
    const hasChildren = (account.children && account.children.length > 0) || account.children_count > 0;
    const isExpanded = expandedAccounts.has(account.id);
    const isDropdownOpen = openDropdown === account.id;

    return (
      <>
        <tr className="hover:bg-gray-50">
          <td className="py-1 pl-3 pr-4 whitespace-nowrap">
            <div className="flex items-center">
              {isChild && <div className="w-3"></div>}
              {hasChildren && (
                <button
                  onClick={() => toggleExpand(account.id)}
                  className="p-0.5 hover:bg-gray-200 rounded mr-1"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-3 h-3 text-gray-500" />
                  ) : (
                    <ChevronRight className="w-3 h-3 text-gray-500" />
                  )}
                </button>
              )}
              <span className="font-medium text-gray-900 text-xs">{account.code}</span>
            </div>
          </td>
          <td className="py-1 pr-4">
            <div className={isChild ? 'pl-3' : ''}>
              <span className="text-gray-900 text-xs">{account.name}</span>
              {hasChildren && (
                <span className="text-[10px] text-blue-600 ml-1">
                  ({account.children?.length || account.children_count})
                </span>
              )}
            </div>
          </td>
          <td className="py-1 pr-4 whitespace-nowrap text-gray-600 text-xs">
            {account.subtype_display || account.account_type_display}
          </td>
          <td className="py-1 pr-4 whitespace-nowrap text-gray-600 text-xs">
            {account.category_name || '-'}
          </td>
          <td className="py-1 pr-4 whitespace-nowrap">
            {account.is_active ? (
              <span className="inline-flex items-center gap-0.5 text-green-700">
                <Eye className="w-3 h-3" />
                <span className="text-[10px]">Active</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5 text-red-600">
                <EyeOff className="w-3 h-3" />
                <span className="text-[10px]">Inactive</span>
              </span>
            )}
          </td>
          <td className="py-1 pr-4 whitespace-nowrap text-right font-medium text-gray-900 text-xs">
            {formatCurrency(account.balance)}
          </td>
          <td className="py-1 pr-3 whitespace-nowrap text-right">
            <div className="relative inline-block" ref={isDropdownOpen ? dropdownRef : null}>
              <button
                onClick={() => setOpenDropdown(isDropdownOpen ? null : account.id)}
                className="flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
              >
                Actions
                <ChevronDownIcon className="w-3 h-3" />
              </button>

              {isDropdownOpen && (
                <div className="absolute right-0 mt-1 w-36 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                  <button
                    onClick={() => {
                      setOpenDropdown(null);
                      toast.info('Transactions view coming soon');
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-gray-700 hover:bg-gray-50"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    Transactions
                  </button>
                  <button
                    onClick={() => {
                      setOpenDropdown(null);
                      toast.info('Statement view coming soon');
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-gray-700 hover:bg-gray-50"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Statement
                  </button>
                  <button
                    onClick={() => {
                      setOpenDropdown(null);
                      toast.info('Download coming soon');
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-gray-700 hover:bg-gray-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>
                  <div className="border-t border-gray-100 my-0.5"></div>
                  {!account.is_system && (
                    <>
                      <button
                        onClick={() => handleEdit(account)}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-gray-700 hover:bg-gray-50"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Update
                      </button>
                      <button
                        onClick={() => handleDelete(account)}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </>
                  )}
                  {account.is_system && (
                    <div className="px-2.5 py-1.5 text-[10px] text-gray-400">
                      System account
                    </div>
                  )}
                </div>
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
      <div className="space-y-6">
        {/* Page Header */}
        <div className="bg-[#D0E76A] rounded-lg border border-gray-200 py-3 px-6">
          <h1 className="text-xl font-bold text-gray-900">Chart of Accounts</h1>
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
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">Chart of Accounts</h1>
          <button
            onClick={handleCreate}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-school-primary-navy text-white text-sm rounded-lg hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            Add Account
          </button>
        </div>
      </div>

      {/* Account Type Tabs - Standalone */}
      <div className="flex items-center gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                activeTab === tab.key
                  ? 'bg-[#D0E76A] text-gray-900'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Accounts Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-school-primary-navy"></div>
          </div>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="py-1.5 pl-3 pr-4 text-left text-xs font-semibold text-gray-700 uppercase">Code</th>
                  <th className="py-1.5 pr-4 text-left text-xs font-semibold text-gray-700 uppercase">Name</th>
                  <th className="py-1.5 pr-4 text-left text-xs font-semibold text-gray-700 uppercase">Type</th>
                  <th className="py-1.5 pr-4 text-left text-xs font-semibold text-gray-700 uppercase">Category</th>
                  <th className="py-1.5 pr-4 text-left text-xs font-semibold text-gray-700 uppercase">Status</th>
                  <th className="py-1.5 pr-4 text-right text-xs font-semibold text-gray-700 uppercase">Balance</th>
                  <th className="py-1.5 pr-3 text-right text-xs font-semibold text-gray-700 uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {hierarchicalAccounts.map((account) => (
                  <AccountRow key={account.id} account={account} />
                ))}
              </tbody>
            </table>

            {accounts.length === 0 && (
              <div className="text-center py-6">
                <p className="text-sm text-gray-500">No accounts found</p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[85vh] overflow-hidden flex flex-col">
            <div className="px-5 py-4 bg-[#D0E76A] flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                {editingAccount ? 'Edit Account' : `${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Account`}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto flex flex-col">
              <div className="flex-1 p-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Subaccount of
                  </label>
                  <select
                    value={formData.parent}
                    onChange={(e) => setFormData({ ...formData, parent: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy bg-white"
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
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Account Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.subtype}
                    onChange={(e) => setFormData({ ...formData, subtype: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy bg-white"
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
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy bg-white"
                  >
                    <option value="">No category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy resize-none"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 text-school-primary-navy focus:ring-school-primary-navy border-gray-300 rounded"
                  />
                  <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
                    Active
                  </label>
                </div>
              </div>

              {/* Footer */}
              <div className="px-5 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors text-sm"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity text-sm bg-school-primary-navy disabled:opacity-50"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
