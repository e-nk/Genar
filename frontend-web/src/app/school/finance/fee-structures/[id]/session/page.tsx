'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Plus,
  Trash2,
  X,
  Calendar,
  DollarSign
} from 'lucide-react';
import { toast } from 'sonner';
import { financeService, FeeStructure } from '@/lib/financeService';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';
import ActivityCard from '@/components/school/ActivityCard';

interface Term {
  id: number;
  name: string;
  abbreviation: string;
  term_number: number;
  start_date: string;
  end_date: string;
  is_current: boolean;
  is_active: boolean;
}

interface FeeItem {
  id: number;
  name: string;
  amount: number;
  is_optional: boolean;
  is_active: boolean;
}

interface SessionFeeItem {
  id: number;
  fee_item: number;
  fee_item_name: string;
  amount: number;
  due_date: string | null;
  is_active: boolean;
}

export default function FeeStructureSessionPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const structureId = parseInt(params.id as string);
  const termId = parseInt(searchParams.get('id') || '0');

  const [structure, setStructure] = useState<FeeStructure | null>(null);
  const [term, setTerm] = useState<Term | null>(null);
  const [sessionFeeItems, setSessionFeeItems] = useState<SessionFeeItem[]>([]);
  const [availableFeeItems, setAvailableFeeItems] = useState<FeeItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Fee Item Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedFeeItem, setSelectedFeeItem] = useState<number | null>(null);
  const [feeAmount, setFeeAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [adding, setAdding] = useState(false);

  // Delete confirmation
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<SessionFeeItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (structureId && termId) {
      fetchData();
    }
  }, [structureId, termId]);

  const fetchData = async () => {
    try {
      setLoading(true);

      // Fetch fee structure
      const structureData = await financeService.getFeeStructure(structureId);
      setStructure(structureData);

      // Fetch term details
      if (structureData.academic_year) {
        const termsData = await api.get<{ terms: Term[] }>(
          `/api/school/academics/academic-years/${structureData.academic_year}/terms`
        );
        const foundTerm = (termsData.terms || []).find(t => t.id === termId);
        setTerm(foundTerm || null);
      }

      // Fetch session fee items
      await fetchSessionFeeItems();

      // Fetch available fee items
      await fetchAvailableFeeItems();
    } catch (error) {
      toast.error('Failed to load session data');
    } finally {
      setLoading(false);
    }
  };

  const fetchSessionFeeItems = async () => {
    try {
      const data = await api.get<{ fee_items: SessionFeeItem[] }>(
        `/api/school/finance/fee-structures/${structureId}/sessions/${termId}/fee-items`
      );
      setSessionFeeItems(data.fee_items || []);
    } catch (error) {
      console.error('Failed to load session fee items');
    }
  };

  const fetchAvailableFeeItems = async () => {
    try {
      const data = await api.get<{ fee_items: FeeItem[] }>(
        '/api/school/finance/fee-items'
      );
      setAvailableFeeItems(data.fee_items || []);
    } catch (error) {
      console.error('Failed to load fee items');
    }
  };

  const handleAddFeeItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFeeItem) {
      toast.error('Please select a fee item');
      return;
    }
    if (!feeAmount || parseFloat(feeAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    setAdding(true);
    try {
      await api.post(
        `/api/school/finance/fee-structures/${structureId}/sessions/${termId}/fee-items`,
        {
          fee_item: selectedFeeItem,
          amount: parseFloat(feeAmount),
          due_date: dueDate || null
        }
      );
      toast.success('Fee item added successfully');
      setShowAddModal(false);
      setSelectedFeeItem(null);
      setFeeAmount('');
      setDueDate('');
      fetchSessionFeeItems();
    } catch (error: any) {
      toast.error(error.message || 'Failed to add fee item');
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteFeeItem = async () => {
    if (!itemToDelete) return;

    setDeleting(true);
    try {
      await api.delete(
        `/api/school/finance/fee-structures/${structureId}/sessions/${termId}/fee-items/${itemToDelete.id}`
      );
      toast.success('Fee item removed successfully');
      setShowDeleteModal(false);
      setItemToDelete(null);
      fetchSessionFeeItems();
    } catch (error: any) {
      toast.error(error.message || 'Failed to remove fee item');
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0
    }).format(amount);
  };

  // Calculate total amount
  const totalAmount = sessionFeeItems.reduce((sum, item) => sum + item.amount, 0);

  // Get fee items not already added to this session
  const availableToAdd = availableFeeItems.filter(
    fi => !sessionFeeItems.some(sfi => sfi.fee_item === fi.id)
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!structure || !term) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Session not found</p>
        <button
          onClick={() => router.back()}
          className="mt-4 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <>
      <A4Container>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push(`/school/finance/fee-structures/${structureId}`)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div>
                <h1 className="text-xl font-bold text-gray-900">{term.name}</h1>
                <p className="text-sm text-gray-600">{structure.name}</p>
              </div>
            </div>

            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
            >
              <Plus className="w-4 h-4" />
              Add Fee Item
            </button>
          </div>

          {/* Main Content */}
          <div className="flex gap-6">
            {/* Left - Session Details & Fee Items */}
            <div className="flex-1 space-y-6">
              {/* Session Info */}
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-[#D0E76A]/30 rounded-lg">
                    <Calendar className="w-5 h-5 text-gray-700" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-gray-900">Session Details</h2>
                    <p className="text-xs text-gray-500">
                      <span className="text-gray-500">Starts:</span> {formatDate(term.start_date)} &nbsp;|&nbsp;
                      <span className="text-gray-500">Ends:</span> {formatDate(term.end_date)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Fee Items List */}
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <div className="bg-[#D0E76A] px-4 py-3 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-gray-900">
                    Fee Items ({sessionFeeItems.length})
                  </h2>
                  <span className="text-sm font-semibold text-gray-900">
                    Total: {formatCurrency(totalAmount)}
                  </span>
                </div>

                <div className="p-4">
                  {sessionFeeItems.length === 0 ? (
                    <div className="text-center py-8">
                      <DollarSign className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-sm text-gray-500">No fee items added yet</p>
                      <button
                        onClick={() => setShowAddModal(true)}
                        className="mt-3 text-sm text-school-primary-navy hover:underline"
                      >
                        Add your first fee item
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {sessionFeeItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between py-3 px-4 bg-gray-50 rounded-lg"
                        >
                          <div>
                            <p className="text-sm font-medium text-gray-900">{item.fee_item_name}</p>
                            {item.due_date && (
                              <p className="text-xs text-gray-500">
                                Due: {formatDate(item.due_date)}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-sm font-semibold text-gray-900">
                              {formatCurrency(item.amount)}
                            </span>
                            <button
                              onClick={() => {
                                setItemToDelete(item);
                                setShowDeleteModal(true);
                              }}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Sidebar - Activity */}
            <div className="w-80 flex-shrink-0">
              <ActivityCard
                createdAt={structure.created_at}
                updatedAt={structure.updated_at}
              />
            </div>
          </div>
        </div>
      </A4Container>

      {/* Add Fee Item Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowAddModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Header */}
            <div className="px-6 py-4 bg-[#D0E76A] flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Add Fee Item</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 hover:bg-white/50 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-700" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleAddFeeItem} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Fee Item *
                </label>
                <select
                  value={selectedFeeItem || ''}
                  onChange={(e) => {
                    const itemId = parseInt(e.target.value);
                    setSelectedFeeItem(itemId);
                    // Pre-fill amount from fee item
                    const item = availableFeeItems.find(fi => fi.id === itemId);
                    if (item) {
                      setFeeAmount(item.amount.toString());
                    }
                  }}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  required
                >
                  <option value="">Select a fee item</option>
                  {availableToAdd.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} {item.is_optional ? '(Optional)' : ''}
                    </option>
                  ))}
                </select>
                {availableToAdd.length === 0 && (
                  <p className="mt-1 text-xs text-gray-500">
                    All fee items have been added to this session
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Amount *
                </label>
                <input
                  type="number"
                  value={feeAmount}
                  onChange={(e) => setFeeAmount(e.target.value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Due Date (Optional)
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                />
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding || availableToAdd.length === 0}
                  className="px-4 py-2 text-sm bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {adding ? 'Adding...' : 'Add Fee Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowDeleteModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Header */}
            <div className="px-6 py-4 bg-red-500 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Remove Fee Item</h2>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="p-1 hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              <p className="text-sm text-gray-700 mb-6">
                Are you sure you want to remove <strong>{itemToDelete.fee_item_name}</strong> from this session?
              </p>

              {/* Footer */}
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteFeeItem}
                  disabled={deleting}
                  className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {deleting ? 'Removing...' : 'Remove'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
