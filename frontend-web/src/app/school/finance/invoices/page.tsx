'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import {
  Plus,
  FileText,
  Check,
  AlertTriangle,
  Clock,
  Download,
  Filter,
  ChevronDown,
  X,
  Search,
  Eye,
  Zap,
  Trash2,
  Calendar
} from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { financeService, Invoice } from '@/lib/financeService';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useFinanceWebSocket } from '@/hooks/useFinanceWebSocket';

const PAGE_SIZE = 50;

interface AcademicSession {
  id: number;
  name: string;
  fee_structure_name: string;
}

export default function InvoicesPage() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Filters
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [tempFilterStatus, setTempFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Selection
  const [selectedInvoices, setSelectedInvoices] = useState<number[]>([]);

  // Batch Update Modal
  const [showBatchUpdateModal, setShowBatchUpdateModal] = useState(false);
  const [academicSessions, setAcademicSessions] = useState<AcademicSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<number | null>(null);
  const [batchUpdating, setBatchUpdating] = useState(false);

  // Delete confirmation
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // WebSocket for real-time updates
  const branchId = typeof window !== 'undefined'
    ? parseInt(localStorage.getItem('active_branch_id') || '0')
    : 0;

  useFinanceWebSocket(branchId, (message) => {
    if (message.type === 'invoice_created' || message.type === 'payment_received' || message.type === 'invoices_generated') {
      fetchInvoices(true);
    }
  });

  useEffect(() => {
    fetchInvoices(true);
  }, [filterStatus]);

  const fetchInvoices = async (reset = false) => {
    try {
      if (reset) {
        setLoading(true);
        setPage(1);
        setHasMore(true);
      }

      const data = await financeService.getInvoices({
        status: filterStatus !== 'all' ? filterStatus : undefined,
      });

      // Sort by date descending (newest first)
      const sortedData = data.sort((a, b) =>
        new Date(b.invoice_date).getTime() - new Date(a.invoice_date).getTime()
      );

      setTotalCount(sortedData.length);

      if (reset) {
        const initialInvoices = sortedData.slice(0, PAGE_SIZE);
        setInvoices(initialInvoices);
        setHasMore(sortedData.length > PAGE_SIZE);
      }
    } catch (error) {
      toast.error('Failed to load invoices');
    } finally {
      setLoading(false);
    }
  };

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;

    try {
      setLoadingMore(true);
      const data = await financeService.getInvoices({
        status: filterStatus !== 'all' ? filterStatus : undefined,
      });

      const sortedData = data.sort((a, b) =>
        new Date(b.invoice_date).getTime() - new Date(a.invoice_date).getTime()
      );

      const nextPage = page + 1;
      const start = (nextPage - 1) * PAGE_SIZE;
      const end = nextPage * PAGE_SIZE;
      const newInvoices = sortedData.slice(start, end);

      if (newInvoices.length > 0) {
        setInvoices(prev => [...prev, ...newInvoices]);
        setPage(nextPage);
        setHasMore(end < sortedData.length);
      } else {
        setHasMore(false);
      }
    } catch (error) {
      console.error('Failed to load more invoices');
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, page, filterStatus]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    if (loading) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [loading, hasMore, loadingMore, loadMore]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return {
          className: 'bg-green-100 text-green-700',
          icon: Check,
          label: 'Paid'
        };
      case 'uncleared':
        return {
          className: 'bg-yellow-100 text-yellow-700',
          icon: Clock,
          label: 'Uncleared'
        };
      case 'unpaid':
        return {
          className: 'bg-red-100 text-red-700',
          icon: AlertTriangle,
          label: 'Unpaid'
        };
      default:
        return {
          className: 'bg-gray-100 text-gray-700',
          icon: FileText,
          label: status
        };
    }
  };

  const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(typeof amount === 'string' ? parseFloat(amount) : amount);
  };

  // Selection handlers
  const handleSelectAll = () => {
    if (selectedInvoices.length === filteredInvoices.length) {
      setSelectedInvoices([]);
    } else {
      setSelectedInvoices(filteredInvoices.map(inv => inv.id));
    }
  };

  const handleSelectInvoice = (invoiceId: number) => {
    setSelectedInvoices(prev =>
      prev.includes(invoiceId)
        ? prev.filter(id => id !== invoiceId)
        : [...prev, invoiceId]
    );
  };

  // Filter handlers
  const handleFilterClick = () => {
    setTempFilterStatus(filterStatus);
    setShowFilterModal(true);
  };

  const handleApplyFilter = () => {
    setFilterStatus(tempFilterStatus);
    setShowFilterModal(false);
    setSelectedInvoices([]);
  };

  // Batch actions
  const handleBatchUpdateClick = async () => {
    // Fetch academic sessions
    try {
      const data = await api.get<{ results: AcademicSession[] }>('/api/school/finance/academic-sessions/');
      setAcademicSessions(data.results || []);
    } catch (error) {
      toast.error('Failed to load academic sessions');
    }
    setShowBatchUpdateModal(true);
  };

  const handleBatchUpdate = async () => {
    if (!selectedSession) {
      toast.error('Please select an academic session');
      return;
    }

    setBatchUpdating(true);
    try {
      await api.post('/api/school/finance/invoices/batch-update/', {
        invoice_ids: selectedInvoices,
        academic_session: selectedSession
      });

      toast.success(`${selectedInvoices.length} invoices updated successfully`);
      setShowBatchUpdateModal(false);
      setSelectedSession(null);
      setSelectedInvoices([]);
      fetchInvoices(true);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update invoices');
    } finally {
      setBatchUpdating(false);
    }
  };

  const handleDeleteSelected = async () => {
    setDeleting(true);
    try {
      await api.post('/api/school/finance/invoices/batch-delete/', {
        invoice_ids: selectedInvoices
      });

      toast.success(`${selectedInvoices.length} invoices deleted successfully`);
      setShowDeleteModal(false);
      setSelectedInvoices([]);
      fetchInvoices(true);
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete invoices');
    } finally {
      setDeleting(false);
    }
  };

  // Filter invoices by search
  const filteredInvoices = invoices.filter(invoice => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      invoice.student_name?.toLowerCase().includes(query) ||
      invoice.student_admission_number?.toLowerCase().includes(query) ||
      invoice.reference?.toLowerCase().includes(query) ||
      invoice.narration?.toLowerCase().includes(query)
    );
  });

  const getFilterLabel = () => {
    switch (filterStatus) {
      case 'paid': return 'Paid';
      case 'unpaid': return 'Unpaid';
      case 'uncleared': return 'Uncleared';
      default: return 'Filter';
    }
  };

  if (loading && invoices.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <A4Container>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-gray-900">Invoices</h1>
              <span className="px-2.5 py-1 bg-[#D0E76A] text-gray-900 text-sm font-medium rounded-full">
                {totalCount}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Batch Actions - show when invoices are selected */}
              {selectedInvoices.length > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-red-600 text-white font-medium hover:bg-red-700 transition-colors text-sm">
                      <Zap className="w-3.5 h-3.5" />
                      Batch Action ({selectedInvoices.length})
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-64">
                    <DropdownMenuItem
                      onClick={handleBatchUpdateClick}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>Update Academic Session</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setShowDeleteModal(true)}
                      className="flex items-center gap-2 cursor-pointer text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete Selected</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              {/* Add Invoice */}
              <button
                onClick={() => router.push('/school/finance/invoices/add')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-school-primary-navy text-white rounded text-sm hover:opacity-90 transition-opacity"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Invoice
              </button>

              {/* Filter Button */}
              <button
                onClick={handleFilterClick}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors text-sm bg-white"
              >
                <Filter className="w-3.5 h-3.5" />
                {getFilterLabel()}
              </button>

              {/* Actions Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors text-sm bg-white">
                    Actions
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem
                    onClick={() => toast.info('Export feature coming soon')}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, admission number, reference, or narration..."
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
            />
          </div>

          {/* Results info */}
          {totalCount > 0 && (
            <p className="text-sm text-gray-600">
              Showing {Math.min(invoices.length, filteredInvoices.length)} of {totalCount} invoices
              {filterStatus !== 'all' && ` (${getFilterLabel()})`}
            </p>
          )}

          {/* Table */}
          {filteredInvoices.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Invoices Found</h3>
              <p className="text-gray-600 mb-6">
                {searchQuery ? 'No invoices match your search' : 'Get started by creating your first invoice'}
              </p>
              {!searchQuery && (
                <button
                  onClick={() => router.push('/school/finance/invoices/add')}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add Invoice
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="w-full">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-2 py-2 text-left w-10">
                      <Checkbox
                        checked={selectedInvoices.length === filteredInvoices.length && filteredInvoices.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                    </th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Date</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Reference</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Profile</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Narration</th>
                    <th className="text-right py-2 px-3 text-xs font-bold text-gray-700">Total</th>
                    <th className="text-right py-2 px-3 text-xs font-bold text-gray-700">Balance</th>
                    <th className="text-center py-2 px-3 text-xs font-bold text-gray-700">Status</th>
                    <th className="text-right py-2 px-3 text-xs font-bold text-gray-700">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredInvoices.map((invoice) => {
                    const statusBadge = getStatusBadge(invoice.status);
                    const StatusIcon = statusBadge.icon;

                    return (
                      <tr
                        key={invoice.id}
                        className={`hover:bg-gray-50 transition-colors ${
                          selectedInvoices.includes(invoice.id) ? 'bg-[#D0E76A]/10' : ''
                        }`}
                      >
                        <td className="px-2 py-2">
                          <Checkbox
                            checked={selectedInvoices.includes(invoice.id)}
                            onCheckedChange={() => handleSelectInvoice(invoice.id)}
                          />
                        </td>
                        <td className="py-2 px-3 text-sm text-gray-600">
                          {new Date(invoice.invoice_date).toLocaleDateString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </td>
                        <td className="py-2 px-3">
                          <button
                            onClick={() => router.push(`/school/finance/invoices/${invoice.id}`)}
                            className="text-sm font-medium text-school-primary-navy hover:underline"
                          >
                            {invoice.reference}
                          </button>
                        </td>
                        <td className="py-2 px-3">
                          <p className="text-sm text-gray-900">
                            <span className="font-medium">{invoice.student_admission_number}</span>{' '}
                            {invoice.student_name}
                          </p>
                        </td>
                        <td className="py-2 px-3">
                          <p className="text-sm text-gray-900 truncate max-w-[200px]">
                            {invoice.narration || invoice.academic_session_name || '-'}
                          </p>
                        </td>
                        <td className="py-2 px-3 text-right">
                          <span className="text-sm font-semibold text-gray-900">
                            {formatCurrency(invoice.total)}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right">
                          <span className={`text-sm font-semibold ${parseFloat(invoice.balance) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                            {formatCurrency(invoice.balance)}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-center">
                          <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full font-medium ${statusBadge.className}`}>
                            <StatusIcon className="w-3 h-3" />
                            {statusBadge.label}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button
                            onClick={() => router.push(`/school/finance/invoices/${invoice.id}`)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-school-primary-navy hover:underline"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Load more trigger */}
              {hasMore && (
                <div ref={loadMoreRef} className="py-4 text-center border-t border-gray-100">
                  {loadingMore ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-school-primary-navy border-t-transparent rounded-full animate-spin" />
                      <span className="text-sm text-gray-600">Loading more...</span>
                    </div>
                  ) : (
                    <span className="text-sm text-gray-400">Scroll for more</span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </A4Container>

      {/* Filter Modal */}
      {showFilterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowFilterModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Header */}
            <div className="px-5 py-4 bg-[#D0E76A] flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Filter Invoices</h2>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={tempFilterStatus}
                onChange={(e) => setTempFilterStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
              >
                <option value="all">All Status</option>
                <option value="unpaid">Unpaid</option>
                <option value="uncleared">Uncleared</option>
                <option value="paid">Paid</option>
              </select>
            </div>

            {/* Footer */}
            <div className="px-5 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyFilter}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity text-sm bg-school-primary-navy"
              >
                Apply Filter
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Update Academic Session Modal */}
      {showBatchUpdateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowBatchUpdateModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Header */}
            <div className="px-5 py-4 bg-[#D0E76A] flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Update Academic Session</h2>
                <p className="text-xs text-gray-700">{selectedInvoices.length} invoice(s) selected</p>
              </div>
              <button
                type="button"
                onClick={() => setShowBatchUpdateModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Academic Session *
              </label>
              <select
                value={selectedSession || ''}
                onChange={(e) => setSelectedSession(e.target.value ? parseInt(e.target.value) : null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
              >
                <option value="">Select academic session</option>
                {academicSessions.map((session) => (
                  <option key={session.id} value={session.id}>
                    {session.name} - {session.fee_structure_name}
                  </option>
                ))}
              </select>
            </div>

            {/* Footer */}
            <div className="px-5 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowBatchUpdateModal(false)}
                disabled={batchUpdating}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBatchUpdate}
                disabled={batchUpdating || !selectedSession}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity text-sm bg-school-primary-navy disabled:opacity-50"
              >
                {batchUpdating ? 'Updating...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowDeleteModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Header */}
            <div className="px-5 py-4 bg-red-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-red-900">Delete Invoices</h2>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="p-1 hover:bg-red-200 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-red-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5">
              <p className="text-gray-700">
                Are you sure you want to delete <strong>{selectedInvoices.length}</strong> invoice(s)? This action cannot be undone.
              </p>
            </div>

            {/* Footer */}
            <div className="px-5 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteSelected}
                disabled={deleting}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity text-sm bg-red-600 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
