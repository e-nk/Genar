'use client';

import { useEffect, useState } from 'react';
import { Plus, ChevronRight, FileText, Check, AlertTriangle, Clock, Download, TrendingUp, DollarSign, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { financeService, Invoice } from '@/lib/financeService';
import A4Container from '@/components/A4Container';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFinanceWebSocket } from '@/hooks/useFinanceWebSocket';

export default function InvoicesPage() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [summary, setSummary] = useState({
    total_invoices: 0,
    unpaid: 0,
    uncleared: 0,
    paid: 0,
    total_amount: 0,
    total_paid: 0,
    total_balance: 0,
  });

  // WebSocket for real-time updates
  const branchId = typeof window !== 'undefined'
    ? parseInt(localStorage.getItem('active_branch_id') || '0')
    : 0;

  useFinanceWebSocket(branchId, (message) => {
    if (message.type === 'invoice_created' || message.type === 'payment_received') {
      fetchInvoices();
      fetchSummary();
    }
  });

  useEffect(() => {
    fetchInvoices();
    fetchSummary();
  }, [filterStatus]);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const data = await financeService.getInvoices({
        status: filterStatus !== 'all' ? filterStatus : undefined,
      });
      setInvoices(data);
    } catch (error) {
      toast.error('Failed to load invoices');
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const data = await financeService.getInvoiceSummary();
      setSummary(data);
    } catch (error) {
      console.error('Failed to load summary');
    }
  };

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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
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
    <A4Container>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-6 h-6 text-school-primary-navy" />
            <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {/* Export logic */}}
              className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors text-sm bg-white"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
            <button
              onClick={() => router.push('/school/finance/invoices/create')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
            >
              <Plus className="w-4 h-4" />
              Add Invoice
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 mb-1">Total Invoices</p>
                <p className="text-2xl font-bold text-gray-900">{summary.total_invoices}</p>
              </div>
              <div className="p-2 bg-blue-50 rounded-lg">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 mb-1">Total Amount</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(summary.total_amount)}
                </p>
              </div>
              <div className="p-2 bg-purple-50 rounded-lg">
                <TrendingUp className="w-5 h-5 text-purple-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 mb-1">Amount Paid</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(summary.total_paid)}
                </p>
              </div>
              <div className="p-2 bg-green-50 rounded-lg">
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs">
              <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full">
                {summary.paid} Paid
              </span>
              <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full">
                {summary.uncleared} Uncleared
              </span>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 mb-1">Outstanding</p>
                <p className="text-2xl font-bold text-red-600">
                  {formatCurrency(summary.total_balance)}
                </p>
              </div>
              <div className="p-2 bg-red-50 rounded-lg">
                <DollarSign className="w-5 h-5 text-red-600" />
              </div>
            </div>
            <div className="mt-2">
              <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full">
                {summary.unpaid} Unpaid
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
              <SelectItem value="unpaid">Unpaid</SelectItem>
              <SelectItem value="uncleared">Uncleared</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        {invoices.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Invoices Found</h3>
            <p className="text-gray-600 mb-6">Get started by creating your first invoice</p>
            <button
              onClick={() => router.push('/school/finance/invoices/create')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
            >
              <Plus className="w-4 h-4" />
              Add Invoice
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
                  <th className="text-left py-3 px-4 text-xs font-bold text-gray-700">Description</th>
                  <th className="text-right py-3 px-4 text-xs font-bold text-gray-700">Total</th>
                  <th className="text-right py-3 px-4 text-xs font-bold text-gray-700">Paid</th>
                  <th className="text-right py-3 px-4 text-xs font-bold text-gray-700">Balance</th>
                  <th className="text-center py-3 px-4 text-xs font-bold text-gray-700">Status</th>
                  <th className="text-right py-3 px-4 text-xs font-bold text-gray-700">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {invoices.map((invoice) => {
                  const statusBadge = getStatusBadge(invoice.status);
                  const StatusIcon = statusBadge.icon;

                  return (
                    <tr key={invoice.id} className="hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{formatDate(invoice.invoice_date)}</p>
                          <p className="text-xs text-gray-500">Due: {formatDate(invoice.due_date)}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm font-medium text-school-primary-navy">
                          {invoice.reference}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          {invoice.student_photo ? (
                            <img
                              src={invoice.student_photo}
                              alt={invoice.student_name}
                              className="w-8 h-8 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                              <Users className="w-4 h-4 text-gray-500" />
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-medium text-gray-900">{invoice.student_name}</p>
                            <p className="text-xs text-gray-500">{invoice.student_admission_number}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div>
                          <p className="text-sm text-gray-900">{invoice.narration || invoice.academic_session_name}</p>
                          <p className="text-xs text-gray-500">{invoice.items.length} items</p>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="text-sm font-semibold text-gray-900">
                          {formatCurrency(invoice.total)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="text-sm font-semibold text-green-700">
                          {formatCurrency(invoice.amount_paid)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className={`text-sm font-semibold ${parseFloat(invoice.balance) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                          {formatCurrency(invoice.balance)}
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
                          onClick={() => router.push(`/school/finance/invoices/${invoice.id}`)}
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
