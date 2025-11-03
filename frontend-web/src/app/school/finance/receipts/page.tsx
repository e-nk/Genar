'use client';

import { useEffect, useState } from 'react';
import { Plus, Search, Filter, Eye, Calendar, DollarSign, Receipt as ReceiptIcon, TrendingUp, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { financeService, Receipt } from '@/lib/financeService';
import A4Container from '@/components/A4Container';
import { useFinanceWebSocket } from '@/hooks/useFinanceWebSocket';

export default function ReceiptsPage() {
  const router = useRouter();
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    status: '',
    start_date: '',
    end_date: '',
  });
  const [summary, setSummary] = useState({
    total_receipts: 0,
    pending: 0,
    complete: 0,
    total_received: 0,
    total_cleared: 0,
    total_overpayment: 0,
  });

  // WebSocket for real-time updates
  const branchId = typeof window !== 'undefined' 
    ? parseInt(localStorage.getItem('active_branch_id') || '0') 
    : 0;
    
  useFinanceWebSocket(branchId, (message) => {
    if (message.type === 'receipt_generated' || message.type === 'payment_received') {
      fetchReceipts();
      fetchSummary();
    }
  });

  useEffect(() => {
    fetchReceipts();
    fetchSummary();
  }, [searchTerm, filters]);

  const fetchReceipts = async () => {
    try {
      setLoading(true);
      const data = await financeService.getReceipts({
        search: searchTerm || undefined,
        status: filters.status || undefined,
        start_date: filters.start_date || undefined,
        end_date: filters.end_date || undefined,
      });
      setReceipts(data);
    } catch (error) {
      toast.error('Failed to load receipts');
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const data = await financeService.getReceiptSummary();
      setSummary(data);
    } catch (error) {
      console.error('Failed to load summary');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'complete':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const clearFilters = () => {
    setFilters({
      status: '',
      start_date: '',
      end_date: '',
    });
    setSearchTerm('');
  };

  if (loading && receipts.length === 0) {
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
      <div className="space-y-4">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 mb-1">Total Receipts</p>
                <p className="text-2xl font-bold text-gray-900">{summary.total_receipts}</p>
              </div>
              <div className="p-2 bg-blue-50 rounded-lg">
                <ReceiptIcon className="w-5 h-5 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 mb-1">Total Received</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(summary.total_received)}
                </p>
              </div>
              <div className="p-2 bg-green-50 rounded-lg">
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 mb-1">Cleared</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(summary.total_cleared)}
                </p>
              </div>
              <div className="p-2 bg-green-50 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
            </div>
            <div className="mt-2">
              <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded">
                {summary.complete} Complete
              </span>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 mb-1">Overpayment</p>
                <p className="text-2xl font-bold text-purple-600">
                  {formatCurrency(summary.total_overpayment)}
                </p>
              </div>
              <div className="p-2 bg-purple-50 rounded-lg">
                <DollarSign className="w-5 h-5 text-purple-600" />
              </div>
            </div>
            <div className="mt-2">
              <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 text-xs rounded">
                {summary.pending} Pending
              </span>
            </div>
          </div>
        </div>

        {/* Main Table Card */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-semibold text-gray-900">All Receipts</h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                {receipts.length}
              </span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 text-gray-700 text-sm rounded hover:bg-gray-50 transition-colors"
              >
                <Filter className="w-4 h-4" />
                Filter
              </button>
              <button
                onClick={() => router.push('/school/finance/receipts/create')}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-school-primary-blue text-white text-sm rounded hover:bg-school-primary-violet transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Receipt
              </button>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
            <div className="flex flex-col gap-3">
              {/* Search */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search by reference, student name, or payment reference..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  />
                </div>
                {(searchTerm || filters.status || filters.start_date || filters.end_date) && (
                  <button
                    onClick={clearFilters}
                    className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Filter Options */}
              {showFilters && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
                    <select
                      value={filters.status}
                      onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                    >
                      <option value="">All Statuses</option>
                      <option value="pending">Pending</option>
                      <option value="complete">Complete</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Start Date</label>
                    <input
                      type="date"
                      value={filters.start_date}
                      onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">End Date</label>
                    <input
                      type="date"
                      value={filters.end_date}
                      onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Reference
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Student
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Payment Method
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Payment Ref
                  </th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Amount Received
                  </th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Cleared
                  </th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Overpayment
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
                {receipts.map((receipt) => (
                  <tr 
                    key={receipt.id} 
                    className="hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => router.push(`/school/finance/receipts/${receipt.id}`)}
                  >
                    <td className="px-4 py-3 text-gray-700">
                      {formatDate(receipt.payment_date)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-school-primary-blue">
                        {receipt.reference}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-gray-900">{receipt.student_name}</p>
                        <p className="text-xs text-gray-500">{receipt.student_admission_number}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {receipt.payment_method_name}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {receipt.payment_reference || '-'}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-gray-900">
                      {formatCurrency(receipt.amount_received)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-green-600">
                      {formatCurrency(receipt.amount_cleared)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`font-medium ${parseFloat(receipt.overpayment) > 0 ? 'text-purple-600' : 'text-gray-400'}`}>
                        {formatCurrency(receipt.overpayment)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(receipt.status)}`}>
                        {receipt.status.charAt(0).toUpperCase() + receipt.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/school/finance/receipts/${receipt.id}`);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs text-school-primary-blue hover:bg-blue-50 rounded transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {receipts.length === 0 && (
            <div className="text-center py-12">
              <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-sm text-gray-500 mb-2">No receipts found</p>
              {(searchTerm || filters.status || filters.start_date || filters.end_date) ? (
                <button
                  onClick={clearFilters}
                  className="text-sm text-school-primary-blue hover:underline"
                >
                  Clear filters
                </button>
              ) : (
                <button
                  onClick={() => router.push('/school/finance/receipts/create')}
                  className="text-sm text-school-primary-blue hover:underline"
                >
                  Create your first receipt
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </A4Container>
  );
}