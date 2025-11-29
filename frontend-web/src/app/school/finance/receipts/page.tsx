'use client';

import { useEffect, useState } from 'react';
import { Plus, ChevronRight, Receipt as ReceiptIcon, Check, Clock, DollarSign, TrendingUp, CheckCircle, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { financeService, Receipt } from '@/lib/financeService';
import A4Container from '@/components/A4Container';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFinanceWebSocket } from '@/hooks/useFinanceWebSocket';

export default function ReceiptsPage() {
  const router = useRouter();
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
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
  }, [filterStatus]);

  const fetchReceipts = async () => {
    try {
      setLoading(true);
      const data = await financeService.getReceipts({
        status: filterStatus !== 'all' ? filterStatus : undefined,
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'complete':
        return {
          className: 'bg-green-100 text-green-700',
          icon: Check,
          label: 'Complete'
        };
      case 'pending':
        return {
          className: 'bg-yellow-100 text-yellow-700',
          icon: Clock,
          label: 'Pending'
        };
      default:
        return {
          className: 'bg-gray-100 text-gray-700',
          icon: ReceiptIcon,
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading && receipts.length === 0) {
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
    <A4Container>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ReceiptIcon className="w-6 h-6 text-school-primary-navy" />
            <h1 className="text-2xl font-bold text-gray-900">Receipts</h1>
          </div>
          <button
            onClick={() => router.push('/school/finance/receipts/create')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
          >
            <Plus className="w-4 h-4" />
            Add Receipt
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
              <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">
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
              <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 text-xs rounded-full">
                {summary.pending} Pending
              </span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-4">
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-40 h-9 text-sm">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="complete">Complete</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        {receipts.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <ReceiptIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Receipts Found</h3>
            <p className="text-gray-600 mb-6">Get started by creating your first receipt</p>
            <button
              onClick={() => router.push('/school/finance/receipts/create')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
            >
              <Plus className="w-4 h-4" />
              Add Receipt
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="text-left py-3 px-4 text-xs font-bold text-gray-700">Date</th>
                  <th className="text-left py-3 px-4 text-xs font-bold text-gray-700">Reference</th>
                  <th className="text-left py-3 px-4 text-xs font-bold text-gray-700">Student</th>
                  <th className="text-left py-3 px-4 text-xs font-bold text-gray-700">Payment Method</th>
                  <th className="text-left py-3 px-4 text-xs font-bold text-gray-700">Payment Ref</th>
                  <th className="text-right py-3 px-4 text-xs font-bold text-gray-700">Received</th>
                  <th className="text-right py-3 px-4 text-xs font-bold text-gray-700">Cleared</th>
                  <th className="text-right py-3 px-4 text-xs font-bold text-gray-700">Overpayment</th>
                  <th className="text-center py-3 px-4 text-xs font-bold text-gray-700">Status</th>
                  <th className="text-right py-3 px-4 text-xs font-bold text-gray-700">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {receipts.map((receipt) => {
                  const statusBadge = getStatusBadge(receipt.status);
                  const StatusIcon = statusBadge.icon;

                  return (
                    <tr key={receipt.id} className="hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <span className="text-sm text-gray-900">{formatDate(receipt.payment_date)}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm font-medium text-school-primary-navy">
                          {receipt.reference}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                            <Users className="w-4 h-4 text-gray-500" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{receipt.student_name}</p>
                            <p className="text-xs text-gray-500">{receipt.student_admission_number}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm text-gray-900">{receipt.payment_method_name}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm text-gray-900">{receipt.payment_reference || '-'}</span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="text-sm font-semibold text-gray-900">
                          {formatCurrency(receipt.amount_received)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="text-sm font-semibold text-green-700">
                          {formatCurrency(receipt.amount_cleared)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className={`text-sm font-semibold ${parseFloat(receipt.overpayment) > 0 ? 'text-purple-600' : 'text-gray-400'}`}>
                          {formatCurrency(receipt.overpayment)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full font-medium ${statusBadge.className}`}>
                          <StatusIcon className="w-3.5 h-3.5" />
                          {statusBadge.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => router.push(`/school/finance/receipts/${receipt.id}`)}
                          className="text-school-primary-navy hover:text-school-primary-navy/80 text-sm font-medium inline-flex items-center gap-1"
                        >
                          View <ChevronRight className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </A4Container>
  );
}
