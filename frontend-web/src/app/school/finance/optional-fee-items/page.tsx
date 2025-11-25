'use client';

import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { financeService, OptionalFeeItem, Account } from '@/lib/financeService';
import A4Container from '@/components/A4Container';
import { useConfirm } from '@/components/ui/confirm-dialog';

export default function OptionalFeeItemsPage() {
  const router = useRouter();
  const confirm = useConfirm();
  const [items, setItems] = useState<OptionalFeeItem[]>([]);
  const [incomeAccounts, setIncomeAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<OptionalFeeItem | null>(null);
  const [formData, setFormData] = useState({
    income_account: '',
    name: '',
    description: '',
    default_amount: '',
    is_active: true,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchItems();
    fetchIncomeAccounts();
  }, []);

  const fetchItems = async () => {
    try {
      setLoading(true);
      const data = await financeService.getOptionalFeeItems();
      setItems(data);
    } catch (error) {
      toast.error('Failed to load optional fee items');
    } finally {
      setLoading(false);
    }
  };

  const fetchIncomeAccounts = async () => {
    try {
      const data = await financeService.getAccounts({ 
        account_type: 'income',
        is_active: true 
      });
      setIncomeAccounts(data);
    } catch (error) {
      console.error('Failed to load income accounts');
    }
  };

  const handleCreate = () => {
    setEditingItem(null);
    setFormData({
      income_account: '',
      name: '',
      description: '',
      default_amount: '',
      is_active: true,
    });
    setShowModal(true);
  };

  const handleEdit = (item: OptionalFeeItem) => {
    setEditingItem(item);
    setFormData({
      income_account: item.income_account?.toString() || '',
      name: item.name,
      description: item.description,
      default_amount: item.default_amount,
      is_active: item.is_active,
    });
    setShowModal(true);
  };

  const handleIncomeAccountChange = (accountId: string) => {
    const account = incomeAccounts.find(acc => acc.id.toString() === accountId);
    if (account) {
      setFormData({
        ...formData,
        income_account: accountId,
        name: account.name,
        description: account.description || formData.description,
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.income_account || !formData.name.trim() || !formData.default_amount) {
      toast.error('Income account, name and default amount are required');
      return;
    }

    try {
      setSubmitting(true);
      if (editingItem) {
        await financeService.updateOptionalFeeItem(editingItem.id, {
          income_account: parseInt(formData.income_account),
          name: formData.name,
          description: formData.description,
          default_amount: formData.default_amount,
          is_active: formData.is_active,
        });
        toast.success('Optional fee item updated successfully');
      } else {
        await financeService.createOptionalFeeItem({
          income_account: parseInt(formData.income_account),
          name: formData.name,
          description: formData.description,
          default_amount: formData.default_amount,
          is_active: formData.is_active,
        });
        toast.success('Optional fee item created successfully');
      }
      setShowModal(false);
      fetchItems();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save optional fee item');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: OptionalFeeItem) => {
    const confirmed = await confirm({
      title: 'Delete Optional Fee Item',
      message: `Delete "${item.name}"? This action cannot be undone.`,
      confirmText: 'Delete',
      variant: 'danger',
    });

    if (!confirmed) {
      return;
    }

    try {
      await financeService.deleteOptionalFeeItem(item.id);
      toast.success('Optional fee item deleted successfully');
      fetchItems();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete optional fee item');
    }
  };

  const formatCurrency = (amount: string) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
    }).format(parseFloat(amount));
  };

  if (loading && items.length === 0) {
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
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 bg-school-primary-blue text-white rounded-t-lg">
          <button
            onClick={() => router.back()}
            className="p-1 hover:bg-white/10 rounded"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-semibold">Optional Fee Items</h1>
            <p className="text-sm text-white/80">Linked to Chart of Accounts (Income)</p>
          </div>
          <button
            onClick={handleCreate}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 text-white text-sm rounded hover:bg-white/20 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Item
          </button>
        </div>

        {/* Info Banner */}
        <div className="px-4 py-3 bg-blue-50 border-b border-blue-200">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> Optional fee items are linked to income accounts from your Chart of Accounts. 
            They can be applied to fee structures or assigned to individual students.
          </p>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Income Account
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Description
                </th>
                <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Default Amount
                </th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-gray-900">{item.name}</p>
                  </td>
                  <td className="px-4 py-2.5">
                    <div>
                      <p className="text-gray-900">{item.income_account_name}</p>
                      <p className="text-xs text-gray-500">{item.income_account_code}</p>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-gray-700">
                    {item.description || '-'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium text-gray-900">
                    {formatCurrency(item.default_amount)}
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    {item.is_active ? (
                      <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-green-100 text-green-800">
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-red-100 text-red-800">
                        Inactive
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => handleEdit(item)}
                        className="p-1 text-gray-600 hover:text-school-primary-blue rounded hover:bg-gray-100"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item)}
                        className="p-1 text-gray-600 hover:text-red-600 rounded hover:bg-gray-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {items.length === 0 && (
          <div className="text-center py-12">
            <p className="text-sm text-gray-500">No optional fee items found</p>
            <button
              onClick={handleCreate}
              className="mt-3 text-sm text-school-primary-blue hover:underline"
            >
              Create your first optional fee item
            </button>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          ></div>
          
          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="sticky top-0 bg-school-primary-blue text-white px-4 py-3 flex items-center justify-between rounded-t-lg">
              <h2 className="text-base font-semibold">
                {editingItem ? 'Edit Optional Fee Item' : 'Create Optional Fee Item'}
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
                  Income Account *
                </label>
                <select
                  value={formData.income_account}
                  onChange={(e) => handleIncomeAccountChange(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  required
                  disabled={!!editingItem}
                >
                  <option value="">Select income account</option>
                  {incomeAccounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.code} - {account.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  From Chart of Accounts (Income)
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  placeholder="Auto-filled from account"
                  required
                />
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
                  placeholder="Optional description"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Default Amount *
                </label>
                <input
                  type="number"
                  value={formData.default_amount}
                  onChange={(e) => setFormData({ ...formData, default_amount: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  placeholder="0.00"
                  step="0.01"
                  required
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
                  {submitting ? 'Saving...' : editingItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </A4Container>
  );
}