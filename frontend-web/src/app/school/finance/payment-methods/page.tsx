'use client';

import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, DollarSign, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { financeService, PaymentMethod, Account } from '@/lib/financeService';
import A4Container from '@/components/A4Container';
import { useConfirm } from '@/components/ui/confirm-dialog';

interface PaymentMethodForm {
  name: string;
  code: string;
  description: string;
  account: string;
  requires_reference: boolean;
  is_default: boolean;
  is_active: boolean;
}

export default function PaymentMethodsPage() {
  const confirm = useConfirm();
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState<PaymentMethodForm>({
    name: '',
    code: '',
    description: '',
    account: '',
    requires_reference: false,
    is_default: false,
    is_active: true,
  });

  useEffect(() => {
    fetchPaymentMethods();
    fetchAccounts();
  }, []);

  const fetchPaymentMethods = async () => {
    try {
      setLoading(true);
      const data = await financeService.getPaymentMethods();
      setPaymentMethods(data);
    } catch (error) {
      toast.error('Failed to load payment methods');
    } finally {
      setLoading(false);
    }
  };

  const fetchAccounts = async () => {
    try {
      const data = await financeService.getAccounts({ 
        account_type: 'asset',
        is_active: true 
      });
      setAccounts(data);
    } catch (error) {
      console.error('Failed to load accounts');
    }
  };

  const handleOpenModal = (method?: PaymentMethod) => {
    if (method) {
      setEditingId(method.id);
      setFormData({
        name: method.name,
        code: method.code,
        description: method.description,
        account: String(method.account),
        requires_reference: method.requires_reference,
        is_default: method.is_default,
        is_active: method.is_active,
      });
    } else {
      setEditingId(null);
      setFormData({
        name: '',
        code: '',
        description: '',
        account: '',
        requires_reference: false,
        is_default: false,
        is_active: true,
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData({
      name: '',
      code: '',
      description: '',
      account: '',
      requires_reference: false,
      is_default: false,
      is_active: true,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.code || !formData.account) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        name: formData.name,
        code: formData.code,
        description: formData.description,
        account: parseInt(formData.account),
        requires_reference: formData.requires_reference,
        is_default: formData.is_default,
        is_active: formData.is_active,
      };

      if (editingId) {
        await financeService.updatePaymentMethod(editingId, payload);
        toast.success('Payment method updated successfully');
      } else {
        await financeService.createPaymentMethod(payload);
        toast.success('Payment method created successfully');
      }

      handleCloseModal();
      fetchPaymentMethods();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save payment method');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    const confirmed = await confirm({
      title: 'Delete Payment Method',
      message: 'Are you sure you want to delete this payment method?',
      confirmText: 'Delete',
      variant: 'danger',
    });

    if (!confirmed) {
      return;
    }

    try {
      await financeService.deletePaymentMethod(id);
      toast.success('Payment method deleted successfully');
      fetchPaymentMethods();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete payment method');
    }
  };

  if (loading) {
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
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold text-gray-900">Payment Methods</h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              {paymentMethods.length}
            </span>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-school-primary-blue text-white text-sm rounded hover:bg-school-primary-violet transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Method
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase">Name</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase">Code</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase">Account</th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-700 uppercase">Requires Ref</th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-700 uppercase">Default</th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-700 uppercase">Status</th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-700 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {paymentMethods.map((method) => (
                <tr key={method.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-gray-400" />
                      <span className="font-medium text-gray-900">{method.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    <code className="px-2 py-0.5 bg-gray-100 rounded text-xs">{method.code}</code>
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    <div>
                      <p className="font-medium">{method.account_name}</p>
                      {method.account_code && (
                        <p className="text-xs text-gray-500">{method.account_code}</p>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {method.requires_reference ? (
                      <CheckCircle className="w-4 h-4 text-green-600 mx-auto" />
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {method.is_default && (
                      <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                        Default
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${
                      method.is_active 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {method.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleOpenModal(method)}
                        className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(method.id)}
                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {paymentMethods.length === 0 && (
          <div className="text-center py-12">
            <DollarSign className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-sm text-gray-500 mb-2">No payment methods found</p>
            <button
              onClick={() => handleOpenModal()}
              className="text-sm text-school-primary-blue hover:underline"
            >
              Create your first payment method
            </button>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                {editingId ? 'Edit Payment Method' : 'Add Payment Method'}
              </h2>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600">
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., M-Pesa, Cash, Bank Transfer"
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Code *</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  placeholder="e.g., MPESA, CASH, BANK"
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Account *</label>
                <select
                  value={formData.account}
                  onChange={(e) => setFormData({ ...formData, account: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  required
                >
                  <option value="">Select account</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.code} - {account.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Where payments via this method will be recorded
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  placeholder="Optional description"
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.requires_reference}
                    onChange={(e) => setFormData({ ...formData, requires_reference: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-700">Requires payment reference</span>
                </label>

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.is_default}
                    onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-700">Set as default</span>
                </label>

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-700">Active</span>
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-3 py-2 text-sm bg-school-primary-blue text-white rounded hover:bg-school-primary-violet disabled:opacity-50"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </A4Container>
  );
}