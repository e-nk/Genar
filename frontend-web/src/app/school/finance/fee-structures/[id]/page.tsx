'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Edit2, Plus, Trash2, Copy, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { financeService, FeeStructure, Account } from '@/lib/financeService';
import A4Container from '@/components/A4Container';
import { useConfirm } from '@/components/ui/confirm-dialog';

export default function FeeStructureDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = parseInt(params.id as string);
  const confirm = useConfirm();

  const [structure, setStructure] = useState<FeeStructure | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [incomeAccounts, setIncomeAccounts] = useState<Account[]>([]);
  const [submitting, setSubmitting] = useState(false);
	const [showActionsMenu, setShowActionsMenu] = useState(false);


  const [itemFormData, setItemFormData] = useState({
    income_account: '',
    name: '',
    description: '',
    amount: '',
    is_optional: false,
    order: 1,
  });

  const [copyFormData, setCopyFormData] = useState({
    source_session_id: '',
    target_session_id: '',
  });

  useEffect(() => {
    fetchStructure();
    fetchIncomeAccounts();
  }, [id]);

  useEffect(() => {
    if (structure && structure.sessions.length > 0 && !activeSessionId) {
      setActiveSessionId(structure.sessions[0].id);
    }
  }, [structure]);

  const fetchStructure = async () => {
    try {
      setLoading(true);
      const data = await financeService.getFeeStructure(id);
      setStructure(data);
    } catch (error) {
      toast.error('Failed to load fee structure');
      router.push('/school/finance/fee-structures');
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

  const handleAddItem = () => {
    if (!activeSessionId) {
      toast.error('Please select a session first');
      return;
    }
    setItemFormData({
      income_account: '',
      name: '',
      description: '',
      amount: '',
      is_optional: false,
      order: 1,
    });
    setShowAddItemModal(true);
  };

  const handleIncomeAccountChange = (accountId: string) => {
    const account = incomeAccounts.find(acc => acc.id.toString() === accountId);
    if (account) {
      setItemFormData({
        ...itemFormData,
        income_account: accountId,
        name: account.name,
        description: account.description || '',
      });
    }
  };

  const handleDelete = async () => {
    setShowActionsMenu(false);

    if (!structure) return;

    const confirmed = await confirm({
      title: 'Delete Fee Structure',
      message: `Are you sure you want to delete "${structure.name}"?\n\nThis will permanently delete:\n- All ${structure.sessions.length} academic sessions\n- All fee items in those sessions\n- Any invoices generated from this structure\n\nThis action cannot be undone!`,
      confirmText: 'Delete',
      variant: 'danger',
    });

    if (!confirmed) return;

    // Double confirmation for destructive action
    const doubleConfirm = await confirm({
      title: 'Final Warning',
      message: 'This will delete ALL data related to this fee structure. Are you absolutely sure?',
      confirmText: 'Yes, Delete Everything',
      variant: 'danger',
    });

    if (!doubleConfirm) return;

    try {
      await financeService.deleteFeeStructure(structure.id);
			toast.success('Fee structure deleted successfully');
			router.push('/school/finance/fee-structures');
		} catch (error: any) {
			toast.error(error.message || 'Failed to delete fee structure');
		}
	};

  const handleSubmitItem = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!itemFormData.income_account || !itemFormData.amount) {
      toast.error('Income account and amount are required');
      return;
    }

    try {
      setSubmitting(true);
      await financeService.createFeeItem({
        session: activeSessionId!,
        name: itemFormData.name,
        description: itemFormData.description,
        amount: itemFormData.amount,
        is_optional: itemFormData.is_optional,
        order: itemFormData.order,
        income_account: parseInt(itemFormData.income_account),
      });

      toast.success('Fee item added successfully');
      setShowAddItemModal(false);
      fetchStructure();
    } catch (error: any) {
      toast.error(error.message || 'Failed to add fee item');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteItem = async (itemId: number) => {
    const confirmed = await confirm({
      title: 'Delete Fee Item',
      message: 'Delete this fee item? This action cannot be undone.',
      confirmText: 'Delete',
      variant: 'danger',
    });

    if (!confirmed) {
      return;
    }

    try {
      await financeService.deleteFeeItem(itemId);
      toast.success('Fee item deleted successfully');
      fetchStructure();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete fee item');
    }
  };

  const handleCopyFromStructure = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!copyFormData.source_session_id || !copyFormData.target_session_id) {
      toast.error('Please select both source and target sessions');
      return;
    }

    try {
      setSubmitting(true);
      const result = await financeService.copyFromStructure(
        id,
        parseInt(copyFormData.source_session_id),
        parseInt(copyFormData.target_session_id)
      );

      toast.success(result.message || 'Fee items copied successfully');
      setShowCopyModal(false);
      fetchStructure();
    } catch (error: any) {
      toast.error(error.message || 'Failed to copy fee items');
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = (amount: string) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
    }).format(parseFloat(amount));
  };

  const activeSession = structure?.sessions.find((s) => s.id === activeSessionId);

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-blue"></div>
        </div>
      </A4Container>
    );
  }

  if (!structure) {
    return null;
  }

  return (
    <A4Container>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 bg-school-primary-blue text-white rounded-t-lg">
					<button
						onClick={() => router.back()}
						className="p-1 hover:bg-white/10 rounded"
					>
						<ArrowLeft className="w-5 h-5" />
					</button>
					<div className="flex-1">
						<h1 className="text-lg font-semibold">{structure.name}</h1>
						<p className="text-sm text-white/80">Fee Structure</p>
					</div>
					<div className="flex gap-2">
						<button
							onClick={() => router.push(`/school/finance/fee-structures/${id}/edit`)}
							className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 text-white text-sm rounded hover:bg-white/20 transition-colors"
						>
							<Edit2 className="w-4 h-4" />
							Update
						</button>
						<button
							onClick={() => setShowCopyModal(true)}
							className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 text-white text-sm rounded hover:bg-white/20 transition-colors"
						>
							<Copy className="w-4 h-4" />
							Copy From
						</button>
						
						{/* Actions Dropdown */}
						<div className="relative">
							<button
								onClick={() => setShowActionsMenu(!showActionsMenu)}
								className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 text-white text-sm rounded hover:bg-white/20 transition-colors"
							>
								Actions
								<ChevronDown className="w-4 h-4" />
							</button>
							
							{showActionsMenu && (
								<>
									<div 
										className="fixed inset-0 z-10"
										onClick={() => setShowActionsMenu(false)}
									></div>
									<div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-20">
										<button
											onClick={handleDelete}
											className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2"
										>
											<Trash2 className="w-4 h-4" />
											Delete Fee Structure
										</button>
									</div>
								</>
							)}
						</div>
					</div>
				</div>

        {/* Academic Sessions & Fee Items */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-4 py-3 border-b border-gray-200 bg-blue-50">
            <h2 className="text-base font-semibold text-gray-900">Academic Sessions</h2>
          </div>

          {/* Session Tabs */}
          <div className="flex border-b border-gray-200 overflow-x-auto">
            {structure.sessions.map((session) => (
              <button
                key={session.id}
                onClick={() => setActiveSessionId(session.id)}
                className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeSessionId === session.id
                    ? 'border-school-primary-blue text-school-primary-blue'
                    : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                }`}
              >
                {session.name}
                <span className="ml-2 text-xs text-gray-500">
                  ({session.fee_items?.length || 0} items)
                </span>
              </button>
            ))}
          </div>

          {/* Session Details */}
          {activeSession && (
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Starts:</span> {new Date(activeSession.start_date).toLocaleDateString()}
                    {' '}<span className="mx-2">•</span>{' '}
                    <span className="font-medium">Ends:</span> {new Date(activeSession.end_date).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Mandatory Total: <span className="font-semibold text-green-700">{formatCurrency(activeSession.mandatory_total)}</span>
                  </p>
                </div>
                <button
                  onClick={handleAddItem}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-school-primary-blue text-white text-sm rounded hover:bg-school-primary-violet transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Item
                </button>
              </div>

              {/* Fee Items Table */}
              <div className="border border-gray-200 rounded overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-700 uppercase">Name</th>
                      <th className="px-4 py-2 text-right text-xs font-semibold text-gray-700 uppercase">Amount</th>
                      <th className="px-4 py-2 text-center text-xs font-semibold text-gray-700 uppercase">Type</th>
                      <th className="px-4 py-2 text-center text-xs font-semibold text-gray-700 uppercase">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {activeSession.fee_items && activeSession.fee_items.length > 0 ? (
                      activeSession.fee_items.map((item) => (
                        <tr key={item.id} className="hover:bg-gray-50">
                          <td className="px-4 py-2">
                            <div>
                              <p className="font-medium text-gray-900">{item.name}</p>
                              {item.description && (
                                <p className="text-xs text-gray-500">{item.description}</p>
                              )}
                              {item.income_account_name && (
                                <p className="text-xs text-blue-600">Account: {item.income_account_name}</p>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-2 text-right font-medium text-gray-900">
                            {formatCurrency(item.amount)}
                          </td>
                          <td className="px-4 py-2 text-center">
                            {item.is_optional ? (
                              <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800">
                                Optional
                              </span>
                            ) : (
                              <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                                Mandatory
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button className="p-1 text-gray-600 hover:text-school-primary-blue rounded hover:bg-gray-100">
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteItem(item.id)}
                                className="p-1 text-gray-600 hover:text-red-600 rounded hover:bg-gray-100"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-500">
                          No fee items added yet
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Fee Item Modal */}
      {showAddItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowAddItemModal(false)}
          ></div>
          
          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="sticky top-0 bg-school-primary-blue text-white px-4 py-3 flex items-center justify-between rounded-t-lg">
              <h2 className="text-base font-semibold">Add Fee Item</h2>
              <button
                onClick={() => setShowAddItemModal(false)}
                className="text-white/80 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitItem} className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Income Account *
                </label>
                <select
                  value={itemFormData.income_account}
                  onChange={(e) => handleIncomeAccountChange(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  required
                >
                  <option value="">Select income account</option>
                  {incomeAccounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.code} - {account.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Select from Chart of Accounts (Income)
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  value={itemFormData.name}
                  onChange={(e) => setItemFormData({ ...itemFormData, name: e.target.value })}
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
                  value={itemFormData.description}
                  onChange={(e) => setItemFormData({ ...itemFormData, description: e.target.value })}
                  rows={2}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Amount *
                  </label>
                  <input
                    type="number"
                    value={itemFormData.amount}
                    onChange={(e) => setItemFormData({ ...itemFormData, amount: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                    step="0.01"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Order
                  </label>
                  <input
                    type="number"
                    value={itemFormData.order}
                    onChange={(e) => setItemFormData({ ...itemFormData, order: parseInt(e.target.value) })}
                    className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_optional"
                  checked={itemFormData.is_optional}
                  onChange={(e) => setItemFormData({ ...itemFormData, is_optional: e.target.checked })}
                  className="w-4 h-4 text-school-primary-blue focus:ring-school-primary-blue border-gray-300 rounded"
                />
                <label htmlFor="is_optional" className="text-xs font-medium text-gray-700">
                  Optional
                </label>
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddItemModal(false)}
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
                  {submitting ? 'Saving...' : 'Add Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Copy Modal - Same as before */}
      {showCopyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowCopyModal(false)}
          ></div>
          
          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="sticky top-0 bg-school-primary-blue text-white px-4 py-3 flex items-center justify-between rounded-t-lg">
              <h2 className="text-base font-semibold">Copy From Fee Structure</h2>
              <button
                onClick={() => setShowCopyModal(false)}
                className="text-white/80 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCopyFromStructure} className="p-4 space-y-3">
              <p className="text-sm text-gray-600">
                Copy fee items from one session to another session within this fee structure.
              </p>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Copy From (Source Session) *
                </label>
                <select
                  value={copyFormData.source_session_id}
                  onChange={(e) => setCopyFormData({ ...copyFormData, source_session_id: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  required
                >
                  <option value="">Select source session</option>
                  {structure.sessions.map((session) => (
                    <option key={session.id} value={session.id}>
                      {session.name} ({session.fee_items?.length || 0} items)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Copy To (Target Session) *
                </label>
                <select
                  value={copyFormData.target_session_id}
                  onChange={(e) => setCopyFormData({ ...copyFormData, target_session_id: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  required
                >
                  <option value="">Select target session</option>
                  {structure.sessions
                    .filter(s => s.id.toString() !== copyFormData.source_session_id)
                    .map((session) => (
                      <option key={session.id} value={session.id}>
                        {session.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCopyModal(false)}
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
                  {submitting ? 'Copying...' : 'Copy Items'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </A4Container>
  );
}