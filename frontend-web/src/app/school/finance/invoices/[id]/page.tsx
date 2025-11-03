// frontend-web/src/app/school/finance/invoices/[id]/page.tsx

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, DollarSign, Printer, Mail, Download, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { financeService, Invoice, PaymentMethod } from '@/lib/financeService';
import A4Container from '@/components/A4Container';

interface PaymentModalProps {
  invoice: Invoice;
  onClose: () => void;
  onSuccess: () => void;
}

function PaymentModal({ invoice, onClose, onSuccess }: PaymentModalProps) {
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    amount: invoice.balance,
    payment_method: '',
    payment_reference: '',
    notes: '',
  });

  useEffect(() => {
    fetchPaymentMethods();
  }, []);

  const fetchPaymentMethods = async () => {
		try {
      const data = await financeService.getPaymentMethods();
			setPaymentMethods(data);
			
			// Set default payment method
			const defaultMethod = data.find((m: PaymentMethod) => m.is_default);
			if (defaultMethod) {
				setFormData(prev => ({ ...prev, payment_method: String(defaultMethod.id) }));
			}
		} catch (error) {
			toast.error('Failed to load payment methods');
		}
	};

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.payment_method) {
      toast.error('Please select a payment method');
      return;
    }

    if (parseFloat(formData.amount) <= 0) {
      toast.error('Amount must be greater than zero');
      return;
    }

    if (parseFloat(formData.amount) > parseFloat(invoice.balance)) {
      toast.error('Amount cannot exceed balance');
      return;
    }

    try {
      setSubmitting(true);
      
      await financeService.recordPayment(invoice.id, {
        amount: parseFloat(formData.amount),
        payment_method: parseInt(formData.payment_method),
        payment_reference: formData.payment_reference,
        notes: formData.notes,
      });

      toast.success('Payment recorded successfully');
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to record payment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Record Payment</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Amount *
            </label>
            <input
              type="number"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              step="0.01"
              max={invoice.balance}
              className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              Outstanding balance: KES {parseFloat(invoice.balance).toLocaleString()}
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Payment Method *
            </label>
            <select
              value={formData.payment_method}
              onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
              className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
              required
            >
              <option value="">Select payment method</option>
              {paymentMethods.map((method) => (
                <option key={method.id} value={method.id}>
                  {method.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Payment Reference
            </label>
            <input
              type="text"
              value={formData.payment_reference}
              onChange={(e) => setFormData({ ...formData, payment_reference: e.target.value })}
              placeholder="e.g., M-Pesa code, Cheque number"
              className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={2}
              placeholder="Additional notes..."
              className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
            />
          </div>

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
              disabled={submitting}
            >
              {submitting ? 'Recording...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function InvoiceDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  useEffect(() => {
    fetchInvoice();
  }, [params.id]);

  const fetchInvoice = async () => {
    try {
      setLoading(true);
      const data = await financeService.getInvoice(parseInt(params.id));
      setInvoice(data);
    } catch (error) {
      toast.error('Failed to load invoice');
      router.push('/school/finance/invoices');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'uncleared':
        return <Clock className="w-5 h-5 text-yellow-600" />;
      case 'unpaid':
        return <AlertCircle className="w-5 h-5 text-red-600" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'uncleared':
        return 'bg-yellow-100 text-yellow-800';
      case 'unpaid':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatCurrency = (amount: string) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(parseFloat(amount));
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  if (loading || !invoice) {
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
              <h1 className="text-lg font-semibold text-gray-900">Invoice {invoice.reference}</h1>
              <p className="text-xs text-gray-500">Created {formatDate(invoice.created_at)}</p>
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
            {parseFloat(invoice.balance) > 0 && (
              <button
                onClick={() => setShowPaymentModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white text-sm rounded hover:bg-green-700"
              >
                <DollarSign className="w-4 h-4" />
                Record Payment
              </button>
            )}
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Status & Summary Bar */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
            <div className="flex items-center gap-3">
              {getStatusIcon(invoice.status)}
              <div>
                <p className="text-sm font-medium text-gray-900">Status</p>
                <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full mt-1 ${getStatusColor(invoice.status)}`}>
                  {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6">
              <div className="text-right">
                <p className="text-xs text-gray-500">Total</p>
                <p className="text-base font-semibold text-gray-900">{formatCurrency(invoice.total)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">Paid</p>
                <p className="text-base font-semibold text-green-600">{formatCurrency(invoice.amount_paid)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">Balance</p>
                <p className={`text-base font-semibold ${parseFloat(invoice.balance) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {formatCurrency(invoice.balance)}
                </p>
              </div>
            </div>
          </div>

          {/* Invoice Details */}
          <div className="grid grid-cols-2 gap-6">
            {/* Bill To */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Bill To</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  {invoice.student_photo ? (
                    <img 
                      src={invoice.student_photo} 
                      alt={invoice.student_name}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center">
                      <span className="text-gray-600 font-medium">
                        {invoice.student_name.split(' ').map(n => n[0]).join('')}
                      </span>
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-gray-900">{invoice.student_name}</p>
                    <p className="text-sm text-gray-500">Adm# {invoice.student_admission_number}</p>
                  </div>
                </div>
                <div className="text-sm text-gray-600 space-y-1 mt-3">
                  <p><span className="text-gray-500">Class:</span> {invoice.classroom_name}</p>
                  <p><span className="text-gray-500">Session:</span> {invoice.academic_session_name}</p>
                  <p><span className="text-gray-500">Fee Structure:</span> {invoice.fee_structure_name}</p>
                </div>
              </div>
            </div>

            {/* Invoice Info */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Invoice Information</h3>
              <div className="text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">Invoice Date:</span>
                  <span className="font-medium text-gray-900">{formatDate(invoice.invoice_date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Due Date:</span>
                  <span className="font-medium text-gray-900">{formatDate(invoice.due_date)}</span>
                </div>
                {invoice.narration && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Narration:</span>
                    <span className="font-medium text-gray-900">{invoice.narration}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Particulars</h3>
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700">Description</th>
                    <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-700">Rate</th>
                    <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-700">Qty</th>
                    <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-700">Discount</th>
                    <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-700">Tax</th>
                    <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-700">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {invoice.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{item.name}</p>
                        {item.description && (
                          <p className="text-xs text-gray-500 mt-0.5">{item.description}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-700">
                        {formatCurrency(String(item.rate))}
                      </td>
                      <td className="px-4 py-3 text-center text-gray-700">
                        {item.quantity}
                      </td>
                      <td className="px-4 py-3 text-right text-red-600">
                        {parseFloat(String(item.discount_amount)) > 0 ? `-${formatCurrency(String(item.discount_amount))}` : '-'}
                      </td>
                      <td className="px-4 py-3 text-right text-blue-600">
                        {parseFloat(String(item.tax_amount)) > 0 ? `+${formatCurrency(String(item.tax_amount))}` : '-'}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-gray-900">
                        {formatCurrency(String(item.line_total))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="flex justify-end mt-4">
              <div className="w-80 space-y-2 text-sm">
                <div className="flex justify-between py-2">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-medium text-gray-900">{formatCurrency(invoice.subtotal)}</span>
                </div>
                {parseFloat(invoice.discount_amount) > 0 && (
                  <div className="flex justify-between py-2 text-red-600">
                    <span>Total Discount:</span>
                    <span className="font-medium">-{formatCurrency(invoice.discount_amount)}</span>
                  </div>
                )}
                {parseFloat(invoice.tax_amount) > 0 && (
                  <div className="flex justify-between py-2 text-blue-600">
                    <span>Total Tax:</span>
                    <span className="font-medium">+{formatCurrency(invoice.tax_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between py-2 border-t-2 border-gray-300 text-base">
                  <span className="font-semibold text-gray-900">Total:</span>
                  <span className="font-bold text-gray-900">{formatCurrency(invoice.total)}</span>
                </div>
                <div className="flex justify-between py-2 text-green-600">
                  <span>Amount Paid:</span>
                  <span className="font-medium">{formatCurrency(invoice.amount_paid)}</span>
                </div>
                <div className="flex justify-between py-2 border-t border-gray-300 text-base">
                  <span className="font-semibold text-gray-900">Balance Due:</span>
                  <span className={`font-bold ${parseFloat(invoice.balance) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {formatCurrency(invoice.balance)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Notes */}
          {invoice.notes && (
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Notes</h3>
              <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded border border-gray-200">
                {invoice.notes}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
        <PaymentModal
          invoice={invoice}
          onClose={() => setShowPaymentModal(false)}
          onSuccess={fetchInvoice}
        />
      )}
    </A4Container>
  );
}