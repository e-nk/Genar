'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Printer, Mail, Download, DollarSign, CheckCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { financeService, Receipt, Invoice } from '@/lib/financeService';
import A4Container from '@/components/A4Container';

interface AssignCreditModalProps {
  receipt: Receipt;
  onClose: () => void;
  onSuccess: () => void;
}

function AssignCreditModal({ receipt, onClose, onSuccess }: AssignCreditModalProps) {
  const [pendingInvoices, setPendingInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    invoice_id: '',
    amount: parseFloat(receipt.overpayment).toString(),
  });

  useEffect(() => {
    fetchPendingInvoices();
  }, []);

  const fetchPendingInvoices = async () => {
    try {
      setLoading(true);
      const invoices = await financeService.getInvoices({
        student: receipt.student,
      });

      // Filter invoices with balance > 0
      const pending = invoices.filter(inv => parseFloat(inv.balance) > 0);
      setPendingInvoices(pending);
    } catch (error) {
      toast.error('Failed to load invoices');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.invoice_id) {
      toast.error('Please select an invoice');
      return;
    }

    if (parseFloat(formData.amount) <= 0) {
      toast.error('Amount must be greater than zero');
      return;
    }

    if (parseFloat(formData.amount) > parseFloat(receipt.overpayment)) {
      toast.error('Amount cannot exceed overpayment');
      return;
    }

    const selectedInvoice = pendingInvoices.find(inv => inv.id === parseInt(formData.invoice_id));
    if (selectedInvoice && parseFloat(formData.amount) > parseFloat(selectedInvoice.balance)) {
      toast.error('Amount cannot exceed invoice balance');
      return;
    }

    try {
      setSubmitting(true);

      await financeService.assignCredit(receipt.id, {
        invoice_id: parseInt(formData.invoice_id),
        amount: parseFloat(formData.amount),
      });

      toast.success('Credit assigned successfully');
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to assign credit');
    } finally {
      setSubmitting(false);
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

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Assign Credit</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            ×
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-blue"></div>
            <p className="text-sm text-gray-500 mt-2">Loading invoices...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 space-y-3">
            <div className="p-3 bg-purple-50 rounded border border-purple-200">
              <p className="text-sm text-purple-900">
                Available overpayment: <span className="font-semibold">{formatCurrency(receipt.overpayment)}</span>
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Select Invoice *
              </label>
              <select
                value={formData.invoice_id}
                onChange={(e) => setFormData({ ...formData, invoice_id: e.target.value })}
                className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                required
              >
                <option value="">Choose invoice</option>
                {pendingInvoices.map((invoice) => (
                  <option key={invoice.id} value={invoice.id}>
                    {invoice.reference} - Balance: {formatCurrency(invoice.balance)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Amount to Assign *
              </label>
              <input
                type="number"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                step="0.01"
                max={receipt.overpayment}
                className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                required
              />
            </div>

            {pendingInvoices.length === 0 && (
              <div className="p-3 bg-blue-50 rounded border border-blue-200">
                <p className="text-sm text-blue-700">
                  No pending invoices available for this student
                </p>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 px-3 py-2 text-sm bg-school-primary-blue text-white rounded hover:bg-school-primary-violet disabled:opacity-50"
                disabled={submitting || pendingInvoices.length === 0}
              >
                {submitting ? 'Assigning...' : 'Assign Credit'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ReceiptDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAssignModal, setShowAssignModal] = useState(false);

  useEffect(() => {
    fetchReceipt();
  }, [params.id]);

  const fetchReceipt = async () => {
    try {
      setLoading(true);
      const data = await financeService.getReceipt(parseInt(params.id));
      setReceipt(data);
    } catch (error) {
      toast.error('Failed to load receipt');
      router.push('/school/finance/receipts');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'complete':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-600" />;
      default:
        return null;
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
      month: 'short',
      year: 'numeric',
    });
  };

  if (loading || !receipt) {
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
            <button
              onClick={() => router.back()}
              className="p-1 hover:bg-gray-50 rounded"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">Receipt {receipt.reference}</h1>
              <p className="text-xs text-gray-500">Created {formatDate(receipt.created_at)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button className="p-2 text-gray-600 hover:bg-gray-50 rounded">
              <Printer className="w-4 h-4" />
            </button>
            <button className="p-2 text-gray-600 hover:bg-gray-50 rounded">
              <Mail className="w-4 h-4" />
            </button>
            <button className="p-2 text-gray-600 hover:bg-gray-50 rounded">
              <Download className="w-4 h-4" />
            </button>
            {parseFloat(receipt.overpayment) > 0 && (
              <button
                onClick={() => setShowAssignModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 text-white text-sm rounded hover:bg-purple-700"
              >
                <DollarSign className="w-4 h-4" />
                Assign Credit
              </button>
            )}
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Status & Summary Bar */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
            <div className="flex items-center gap-3">
              {getStatusIcon(receipt.status)}
              <div>
                <p className="text-sm font-medium text-gray-900">Status</p>
                <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full mt-1 ${getStatusColor(receipt.status)}`}>
                  {receipt.status.charAt(0).toUpperCase() + receipt.status.slice(1)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6">
              <div className="text-right">
                <p className="text-xs text-gray-500">Amount Received</p>
                <p className="text-base font-semibold text-gray-900">{formatCurrency(receipt.amount_received)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">Amount Cleared</p>
                <p className="text-base font-semibold text-green-600">{formatCurrency(receipt.amount_cleared)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">Overpayment</p>
                <p className={`text-base font-semibold ${parseFloat(receipt.overpayment) > 0 ? 'text-purple-600' : 'text-gray-400'}`}>
                  {formatCurrency(receipt.overpayment)}
                </p>
              </div>
            </div>
          </div>

          {/* Receipt Details */}
          <div className="grid grid-cols-2 gap-6">
            {/* Received From */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Received From</h3>
              <div className="space-y-2">
                <div>
                  <p className="font-medium text-gray-900 text-base">{receipt.student_name}</p>
                  <p className="text-sm text-gray-500">Admission # {receipt.student_admission_number}</p>
                </div>
              </div>
            </div>

            {/* Payment Information */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Payment Information</h3>
              <div className="text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">Payment Date:</span>
                  <span className="font-medium text-gray-900">{formatDate(receipt.payment_date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Payment Method:</span>
                  <span className="font-medium text-gray-900">{receipt.payment_method_name}</span>
                </div>
                {receipt.payment_reference && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Payment Reference:</span>
                    <span className="font-medium text-gray-900">{receipt.payment_reference}</span>
                  </div>
                )}
                {receipt.narration && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Narration:</span>
                    <span className="font-medium text-gray-900">{receipt.narration}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Applied to Invoices */}
          {receipt.items.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Applied to Invoices</h3>
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700">Invoice Reference</th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-700">Invoice Total</th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-700">Amount Applied</th>
                      <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-700">Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {receipt.items.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <button
                            onClick={() => router.push(`/school/finance/invoices/${item.invoice}`)}
                            className="font-medium text-school-primary-blue hover:underline"
                          >
                            {item.invoice_reference}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right text-gray-700">
                          {formatCurrency(item.invoice_total)}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-green-600">
                          {formatCurrency(item.amount)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {item.is_credit ? (
                            <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-purple-100 text-purple-800">
                              Credit
                            </span>
                          ) : (
                            <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-green-100 text-green-800">
                              Direct
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Summary */}
          <div className="flex justify-end">
            <div className="w-80 space-y-2 text-sm">
              <div className="flex justify-between py-2">
                <span className="text-gray-600">Amount Received:</span>
                <span className="font-medium text-gray-900">{formatCurrency(receipt.amount_received)}</span>
              </div>
              <div className="flex justify-between py-2 text-green-600">
                <span>Amount Cleared:</span>
                <span className="font-medium">{formatCurrency(receipt.amount_cleared)}</span>
              </div>
              <div className="flex justify-between py-2 border-t border-gray-300">
                <span className="font-semibold text-gray-900">Overpayment/Credit:</span>
                <span className={`font-bold ${parseFloat(receipt.overpayment) > 0 ? 'text-purple-600' : 'text-gray-400'}`}>
                  {formatCurrency(receipt.overpayment)}
                </span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {receipt.notes && (
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Notes</h3>
              <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded border border-gray-200">
                {receipt.notes}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Assign Credit Modal */}
      {showAssignModal && (
        <AssignCreditModal
          receipt={receipt}
          onClose={() => setShowAssignModal(false)}
          onSuccess={fetchReceipt}
        />
      )}
    </A4Container>
  );
}