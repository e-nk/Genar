'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Download, Printer, Mail, MessageSquare, MoreVertical, Edit2, Trash2, Receipt as ReceiptIcon } from 'lucide-react';
import { toast } from 'sonner';
import { financeService } from '@/lib/financeService';
import { api } from '@/lib/api';
import { useConfirm } from '@/components/ui/confirm-dialog';

interface InvoiceItem {
  id: number;
  name: string;
  description: string;
  rate: number;
  quantity: number;
  discount_type: 'fixed' | 'percentage';
  discount_value: number;
  discount_reason: string;
  tax_rate: number;
  line_total: number;
  order: number;
}

interface Receipt {
  id: number;
  reference: string;
  amount_received: string;
  payment_method_name: string;
  payment_date: string;
  status: string;
}

interface Invoice {
  id: number;
  reference: string;
  student_name: string;
	student: number;
  student_admission_number: string;
  student_photo?: string;
  classroom_name: string;
	classroom: number;
  academic_session_name: string;
	academic_session: number;
  fee_structure_name: string;
	fee_structure: number;
  invoice_date: string;
  due_date: string;
  subtotal: string;
  discount_amount: string;
  tax_amount: string;
  total: string;
  amount_paid: string;
  balance: string;
  status: 'unpaid' | 'uncleared' | 'paid';
  narration: string;
  notes: string;
  branch_name: string;
  created_by_name: string;
  items: InvoiceItem[];
  receipts?: Receipt[];
  created_at: string;
}

interface SchoolInfo {
  name: string;
  logo?: string;
  address: string;
  phone: string;
  email: string;
}

export default function InvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const invoiceId = params.id as string;
  const confirm = useConfirm();

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [schoolInfo, setSchoolInfo] = useState<SchoolInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [showActions, setShowActions] = useState(false);

  useEffect(() => {
    fetchInvoice();
    fetchSchoolInfo();
  }, [invoiceId]);

  const fetchInvoice = async () => {
    try {
      setLoading(true);
      const data = await financeService.getInvoice(parseInt(invoiceId));
      setInvoice(data);
    } catch (error) {
      toast.error('Failed to load invoice');
      router.push('/school/finance/invoices');
    } finally {
      setLoading(false);
    }
  };

  const fetchSchoolInfo = async () => {
		try {
			const data = await api.get<any>('/api/school/settings');
			const settings = await financeService.getFinanceSettings();
			
			setSchoolInfo({
				name: settings.branch_name || localStorage.getItem('active_branch_name') || 'School Name',
				logo: data.school_logo || null,
				address: data.school_address || '',
				phone: data.school_phone || '',
				email: data.school_email || '',
			});
		} catch (error) {
			console.error('Failed to load school info:', error);
			// Fallback to localStorage
			setSchoolInfo({
				name: localStorage.getItem('active_branch_name') || 'School Name',
				//logo: null,
				address: '',
				phone: '',
				email: '',
			});
		}
	};

  const getStatusBadge = (status: string) => {
    const badges = {
      paid: 'bg-green-100 text-green-800',
      unpaid: 'bg-red-100 text-red-800',
      uncleared: 'bg-yellow-100 text-yellow-800',
    };
    return badges[status as keyof typeof badges] || 'bg-gray-100 text-gray-800';
  };

  const formatCurrency = (amount: string | number) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-KE', {
      style: 'decimal',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    toast.info('PDF download coming soon');
  };

  const handleDelete = async () => {
    const confirmed = await confirm({
      title: 'Delete Invoice',
      message: 'Are you sure you want to delete this invoice?',
      confirmText: 'Delete',
      variant: 'danger',
    });

    if (!confirmed) return;

    try {
      await financeService.deleteInvoice(parseInt(invoiceId));
      toast.success('Invoice deleted successfully');
      router.push('/school/finance/invoices');
    } catch (error) {
      toast.error('Failed to delete invoice');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#623CA7]"></div>
      </div>
    );
  }

  if (!invoice) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-4">
      {/* Top Bar - No Print */}
      <div className="max-w-4xl mx-auto px-4 mb-4 print:hidden">
        <div className="flex items-center justify-between">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => router.push(`/school/finance/receipts/create?invoice=${invoiceId}`)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#623CA7] text-white text-sm rounded hover:bg-[#4F2F87]"
            >
              <ReceiptIcon className="w-4 h-4" />
              Receipt
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 text-gray-700 text-sm rounded hover:bg-gray-50"
            >
              <MessageSquare className="w-4 h-4" />
              SMS
            </button>

            <div className="relative">
              <button
                onClick={() => setShowActions(!showActions)}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 text-gray-700 text-sm rounded hover:bg-gray-50"
              >
                Actions
                <MoreVertical className="w-4 h-4" />
              </button>

              {showActions && (
                <div className="absolute right-0 mt-1 w-48 bg-white border border-gray-200 rounded shadow-lg z-10">
                  <button
                    onClick={() => {
                      handlePrint();
                      setShowActions(false);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <Printer className="w-4 h-4" />
                    Print
                  </button>
                  <button
                    onClick={() => {
                      handleDownload();
                      setShowActions(false);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <Download className="w-4 h-4" />
                    Download PDF
                  </button>
                  <button
                    onClick={() => {
                      router.push(`/school/finance/invoices/${invoiceId}/edit`);
                      setShowActions(false);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      handleDelete();
                      setShowActions(false);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Invoice Container - A4 Portrait */}
      <div className="max-w-4xl mx-auto bg-white shadow-sm print:shadow-none print:max-w-full">
        {/* Header */}
        <div className="border-b border-gray-200 px-6 py-3">
          <div className="flex items-start justify-between">
            <h1 className="text-lg font-semibold text-gray-900">
              Invoice #{invoice.reference}
              <span className={`ml-3 inline-flex px-2 py-0.5 text-xs font-medium rounded ${getStatusBadge(invoice.status)}`}>
                {invoice.status.toUpperCase()}
              </span>
            </h1>

            <div className="flex items-center gap-4 text-xs text-gray-600 print:hidden">
              <div className="flex items-center gap-1">
                <Mail className="w-3.5 h-3.5" />
                <span>0</span>
              </div>
              <div className="flex items-center gap-1">
                <Download className="w-3.5 h-3.5" />
                <span>0</span>
              </div>
              <div className="flex items-center gap-1">
                <span>%</span>
                <span>0</span>
              </div>
              <div className="flex items-center gap-1">
                <Printer className="w-3.5 h-3.5" />
                <span>0</span>
              </div>
            </div>
          </div>

          {invoice.narration && (
            <div className="mt-2">
              <span className="text-xs font-medium text-gray-700">Narration: </span>
              <a href="#" className="text-xs text-blue-600 hover:underline">
                {invoice.narration}
              </a>
            </div>
          )}
        </div>

        {/* School & Student Info - Compact */}
        <div className="grid grid-cols-3 gap-4 px-6 py-4 border-b border-gray-200">
          {/* School Logo */}
          <div className="flex items-start">
            {schoolInfo?.logo ? (
              <img src={schoolInfo.logo} alt="School Logo" className="h-16 w-16 object-contain" />
            ) : (
              <div className="h-16 w-16 bg-gray-100 rounded flex items-center justify-center">
                <span className="text-xs text-gray-500">Logo</span>
              </div>
            )}
          </div>

          {/* School Info - Center */}
          <div className="text-center">
            <h2 className="text-sm font-bold text-gray-900 uppercase leading-tight">
              {schoolInfo?.name || invoice.branch_name}
            </h2>
            <p className="text-xs text-gray-600 mt-0.5">{schoolInfo?.address}</p>
            <p className="text-xs text-gray-600">{schoolInfo?.phone}</p>
            <p className="text-xs text-gray-600">{schoolInfo?.email}</p>
            <button className="text-xs text-blue-600 hover:underline mt-0.5">
              Update Contact
            </button>
          </div>

          {/* Invoice To - Right */}
          <div className="text-right">
            <h3 className="text-base font-bold text-gray-900">
							<span className={`ml-3 inline-flex px-2 py-0.5 text-xs font-medium rounded ${getStatusBadge(invoice.status)}`}>
                {invoice.status.toUpperCase()}
              </span> INVOICE
            </h3>
            <div className="mt-2">
              <p className="text-xs text-gray-500">Invoice To</p>
              <p className="text-sm font-semibold text-gray-900">{invoice.student_name}</p>
              <p className="text-xs text-gray-600">Admission # {invoice.student_admission_number}</p>
            </div>
          </div>
        </div>

        {/* Invoice Details - Compact Grid */}
        <div className="grid grid-cols-3 gap-x-6 gap-y-2 px-6 py-3 bg-gray-50 text-xs">
          <div>
            <span className="text-gray-600">Reference</span>
            <p className="font-medium text-gray-900">{invoice.reference}</p>
          </div>
          <div>
            <span className="text-gray-600">Invoice Date</span>
            <p className="font-medium text-blue-600">{formatDate(invoice.invoice_date)}</p>
          </div>
          <div>
            <span className="text-gray-600">Due Date</span>
            <p className="font-medium text-blue-600">{formatDate(invoice.due_date)}</p>
          </div>
          <div>
            <span className="text-gray-600">Classroom</span>
            <p className="font-medium text-blue-600">{invoice.classroom_name}</p>
          </div>
          <div>
            <span className="text-gray-600">Academic Session</span>
            <p className="font-medium text-blue-600">{invoice.academic_session_name}</p>
          </div>
          <div>
            <span className="text-gray-600">Fee Structure</span>
            <p className="font-medium text-blue-600">{invoice.fee_structure_name}</p>
          </div>
        </div>

        {/* Items Table - Compact */}
        <div className="px-6 py-4">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-300">
                <th className="pb-2 text-left font-semibold text-gray-700">Particulars</th>
                <th className="pb-2 text-right font-semibold text-gray-700">Rate</th>
                <th className="pb-2 text-center font-semibold text-gray-700">Quantity</th>
                <th className="pb-2 text-right font-semibold text-gray-700">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, index) => (
                <tr key={item.id} className={index !== invoice.items.length - 1 ? 'border-b border-gray-100' : ''}>
                  <td className="py-2.5">
                    <p className="font-medium text-gray-900">{item.name}</p>
                    {item.description && (
                      <p className="text-xs text-gray-500 mt-0.5">{item.description}</p>
                    )}
                    {parseFloat(String(item.discount_value)) > 0 && (
                      <p className="text-xs text-red-600 mt-0.5">
                        {item.discount_reason} Discount: {item.discount_type === 'percentage' 
                          ? `${item.discount_value}%` 
                          : `KES ${formatCurrency(item.discount_value)}`}
                      </p>
                    )}
                  </td>
                  <td className="py-2.5 text-right text-gray-700">
                    {formatCurrency(item.rate)}
                  </td>
                  <td className="py-2.5 text-center text-gray-700">
                    {item.quantity}
                  </td>
                  <td className="py-2.5 text-right font-medium text-gray-900">
                    {formatCurrency(item.line_total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals - Compact Right Aligned */}
        <div className="px-6 pb-4">
          <div className="flex justify-end">
            <div className="w-80 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-600">Subtotal</span>
                <span className="font-medium text-gray-900">{formatCurrency(invoice.subtotal)}</span>
              </div>
              {parseFloat(invoice.discount_amount) > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>Discount</span>
                  <span className="font-medium">-{formatCurrency(invoice.discount_amount)}</span>
                </div>
              )}
              {parseFloat(invoice.tax_amount) > 0 && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Tax</span>
                  <span className="font-medium text-gray-900">{formatCurrency(invoice.tax_amount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-1.5 border-t border-gray-300">
                <span className="font-semibold text-gray-900">Total</span>
                <span className="font-semibold text-gray-900">{formatCurrency(invoice.total)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Amount Paid</span>
                <span className="font-medium text-gray-900">-{formatCurrency(invoice.amount_paid)}</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-gray-300">
                <span className="font-semibold text-gray-900">Invoice Balance</span>
                <span className="font-semibold text-green-600">KES {formatCurrency(invoice.balance)}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-gray-900">Account Balance</span>
                <span className="font-semibold text-green-600">KES {formatCurrency(invoice.balance)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Note */}
        {invoice.notes && (
          <div className="px-6 pb-3">
            <p className="text-xs font-medium text-gray-700">Note</p>
            <p className="text-xs text-gray-600 mt-1">{invoice.notes}</p>
          </div>
        )}

        {/* Issued By */}
        <div className="px-6 pb-4">
          <p className="text-xs text-gray-600">
            Issued by {invoice.created_by_name}
          </p>
        </div>

        {/* Update Payment Information Link */}
        <div className="px-6 pb-4">
          <button className="text-xs text-blue-600 hover:underline">
            Update Payment Information
          </button>
        </div>

        {/* Payments / Clearances Section */}
        <div className="border-t border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-900">
              Payments / Clearances
              {invoice.receipts && invoice.receipts.length > 0 && (
                <span className="ml-2 inline-flex items-center justify-center w-5 h-5 text-xs font-medium rounded-full bg-gray-200 text-gray-700">
                  {invoice.receipts.length}
                </span>
              )}
            </h3>
            <span className="text-xs font-medium text-gray-900">
              Total: KES {formatCurrency(invoice.amount_paid)}
            </span>
          </div>

          {invoice.receipts && invoice.receipts.length > 0 ? (
            <div className="space-y-2">
              {invoice.receipts.map((receipt) => (
                <div
                  key={receipt.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded border border-gray-200"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded border border-gray-200 flex items-center justify-center">
                      <ReceiptIcon className="w-5 h-5 text-gray-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-blue-600">{receipt.reference}</p>
                      <p className="text-xs text-gray-500">{formatDate(receipt.payment_date)}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">
                        KES {formatCurrency(receipt.amount_received)}
                      </p>
                      <p className="text-xs text-gray-500">{receipt.payment_method_name}</p>
                    </div>

                    <button
                      onClick={() => router.push(`/school/finance/receipts/${receipt.id}`)}
                      className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700"
                    >
                      View
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-500 text-center py-4">
              No payments recorded yet
            </p>
          )}
        </div>
      </div>
    </div>
  );
}