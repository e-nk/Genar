'use client';

import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { financeService, PaymentMethod } from '@/lib/financeService';
import A4Container from '@/components/A4Container';

export default function PaymentMethodsPage() {
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    method_type: 'cash' as PaymentMethod['method_type'],
    requires_reference: false,
    is_active: true,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchMethods();
  }, []);

  const fetchMethods = async () => {
    try {
      setLoading(true);
      const data = await financeService.getPaymentMethods();
      setMethods(data);
    } catch (error) {
      toast.error('Failed to load payment methods');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingMethod(null);
    setFormData({
      name: '',
      method_type: 'cash',
      requires_reference: false,
      is_active: true,
    });
    setShowModal(true);
  };

  const handleEdit = (method: PaymentMethod) => {
    setEditingMethod(method);
    setFormData({
      name: method.name,
      method_type: method.method_type,
      requires_reference: method.requires_reference,
      is_active: method.is_active,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error('Payment method name is required');
      return;
    }

    try {
      setSubmitting(true);
      if (editingMethod) {
        await financeService.updatePaymentMethod(editingMethod.id, formData);
        toast.success('Payment method updated successfully');
      } else {
        await financeService.createPaymentMethod(formData);
        toast.success('Payment method created successfully');
      }
      setShowModal(false);
      fetchMethods();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save payment method');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (method: PaymentMethod) => {
    if (method.is_system) {
      toast.error('Cannot delete system payment methods');
      return;
    }

    if (!window.confirm(`Delete payment method "${method.name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await financeService.deletePaymentMethod(method.id);
      toast.success('Payment method deleted successfully');
      fetchMethods();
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
          <h1 className="text-xl font-semibold text-gray-900">Payment Methods</h1>
          <button
            onClick={handleCreate}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-school-primary-blue text-white text-sm rounded hover:bg-school-primary-violet transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Payment Method
          </button>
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
                  Type
                </th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Requires Reference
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
              {methods.map((method) => (
                <tr key={method.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900">{method.name}</span>
                      {method.is_system && (
                        <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                          System
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap text-gray-700">
                    {method.method_type_display}
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap text-center text-gray-900">
                    {method.requires_reference ? 'Yes' : 'No'}
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap text-center">
                    {method.is_active ? (
                      <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-green-100 text-green-800">
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-red-100 text-red-800">
                        Inactive
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    {!method.is_system && (
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleEdit(method)}
                          className="p-1 text-gray-600 hover:text-school-primary-blue rounded hover:bg-gray-100"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(method)}
                          className="p-1 text-gray-600 hover:text-red-600 rounded hover:bg-gray-100"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {methods.length === 0 && (
          <div className="text-center py-8">
            <p className="text-sm text-gray-500">No payment methods found</p>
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
                {editingMethod ? 'Edit Payment Method' : 'Create Payment Method'}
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
                  Method Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  placeholder="e.g., Cash, M-Pesa"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Method Type *
                </label>
                <select
                  value={formData.method_type}
                  onChange={(e) => setFormData({ ...formData, method_type: e.target.value as PaymentMethod['method_type'] })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                >
                  <option value="cash">Cash</option>
                  <option value="mobile_money">Mobile Money</option>
                  <option value="bank">Bank Transfer</option>
                  <option value="cheque">Cheque</option>
                  <option value="eft">EFT</option>
                  <option value="in_kind">In-Kind</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="requires_reference"
                  checked={formData.requires_reference}
                  onChange={(e) => setFormData({ ...formData, requires_reference: e.target.checked })}
                  className="w-3.5 h-3.5 text-school-primary-blue focus:ring-school-primary-blue border-gray-300 rounded"
                />
                <label htmlFor="requires_reference" className="text-xs font-medium text-gray-700">
                  Requires reference number
                </label>
              </div>

              <div className="flex items-center gap-2">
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
                  {submitting ? 'Saving...' : editingMethod ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </A4Container>
  );
}