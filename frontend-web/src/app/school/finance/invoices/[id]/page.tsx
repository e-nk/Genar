'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Download,
  Printer,
  Mail,
  MessageSquare,
  MoreVertical,
  Edit2,
  Trash2,
  Receipt as ReceiptIcon,
  Eye,
  MousePointerClick,
  MessageSquareText,
  SquarePen,
  X,
  School,
  ChevronDown,
} from 'lucide-react';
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

interface Branch {
  id: number;
  name: string;
  code: string;
  address?: string;
  phone?: string;
  email?: string;
  logo_url?: string | null;
}

export default function InvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const invoiceId = params.id as string;
  const confirm = useConfirm();

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [branch, setBranch] = useState<Branch | null>(null);
  const [loading, setLoading] = useState(true);
  const [showActions, setShowActions] = useState(false);

  // Narration Modal
  const [showNarrationModal, setShowNarrationModal] = useState(false);
  const [tempNarration, setTempNarration] = useState('');
  const [savingNarration, setSavingNarration] = useState(false);

  useEffect(() => {
    fetchInvoice();
    fetchBranchInfo();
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

  const fetchBranchInfo = async () => {
    try {
      const branchData = localStorage.getItem('active_branch');
      if (branchData) {
        const parsedBranch = JSON.parse(branchData);
        const fullBranch = await api.get<Branch>(`/api/school/branches/${parsedBranch.id}/`);
        setBranch(fullBranch);
      }
    } catch (error) {
      console.error('Failed to load branch info:', error);
      try {
        const branchData = localStorage.getItem('active_branch');
        if (branchData) {
          const parsedBranch = JSON.parse(branchData);
          setBranch({
            id: parsedBranch.id,
            name: parsedBranch.name || 'School Name',
            code: parsedBranch.code || '',
            address: parsedBranch.address || '',
            phone: parsedBranch.phone || '',
            email: parsedBranch.email || '',
            logo_url: parsedBranch.logo_url || null,
          });
        }
      } catch {
        setBranch({
          id: 0,
          name: 'School Name',
          code: '',
          address: '',
          phone: '',
          email: '',
          logo_url: null,
        });
      }
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      paid: 'bg-green-100 text-green-700',
      unpaid: 'bg-red-100 text-red-700',
      uncleared: 'bg-yellow-100 text-yellow-700',
    };
    return badges[status as keyof typeof badges] || 'bg-gray-100 text-gray-700';
  };

  const formatCurrency = (amount: string | number) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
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

  const handleOpenNarrationModal = () => {
    setTempNarration(invoice?.narration || '');
    setShowNarrationModal(true);
  };

  const handleSaveNarration = async () => {
    if (!invoice) return;

    setSavingNarration(true);
    try {
      await financeService.updateInvoice(invoice.id, { narration: tempNarration });
      setInvoice({ ...invoice, narration: tempNarration });
      setShowNarrationModal(false);
      toast.success('Narration updated');
    } catch (error) {
      toast.error('Failed to update narration');
    } finally {
      setSavingNarration(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-navy"></div>
      </div>
    );
  }

  if (!invoice) {
    return null;
  }

  return (
    <>
      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-invoice,
          #printable-invoice * {
            visibility: visible;
          }
          #printable-invoice {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }
          body {
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* A4 Portrait Container */}
      <div className="mx-auto w-full max-w-[753px] px-4 print:px-0 print:max-w-full">
        {/* Page Header - Hidden on print */}
        <div className="mb-4 no-print">
          {/* Title Row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-gray-900">
                Invoice #{invoice.reference}
              </h1>
              <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${getStatusBadge(invoice.status)}`}>
                {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => router.push(`/school/finance/receipts/add?invoice=${invoiceId}`)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-school-primary-navy text-white text-sm rounded-lg hover:opacity-90"
              >
                <ReceiptIcon className="w-4 h-4" />
                Receipt
              </button>

              <button
                onClick={() => toast.info('SMS feature coming soon')}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50"
              >
                <MessageSquare className="w-4 h-4" />
                SMS
              </button>

              <div className="relative">
                <button
                  onClick={() => setShowActions(!showActions)}
                  className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50"
                >
                  Actions
                  <ChevronDown className="w-4 h-4" />
                </button>

                {showActions && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setShowActions(false)}
                    />
                    <div className="absolute right-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
                      <button
                        onClick={() => {
                          handlePrint();
                          setShowActions(false);
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 first:rounded-t-lg"
                      >
                        <Printer className="w-4 h-4" />
                        Print
                      </button>
                      <button
                        onClick={() => {
                          handleDownload();
                          setShowActions(false);
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        <Download className="w-4 h-4" />
                        Download PDF
                      </button>
                      <button
                        onClick={() => {
                          router.push(`/school/finance/invoices/${invoiceId}/edit`);
                          setShowActions(false);
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        <Edit2 className="w-4 h-4" />
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          handleDelete();
                          setShowActions(false);
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 last:rounded-b-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Activity Icons Row */}
          <div className="flex items-center gap-6 mt-3 text-gray-500">
            <div className="flex items-center gap-1.5" title="Emails sent">
              <Mail className="w-4 h-4" />
              <span className="text-xs font-medium">0</span>
            </div>
            <div className="flex items-center gap-1.5" title="Views">
              <Eye className="w-4 h-4" />
              <span className="text-xs font-medium">0</span>
            </div>
            <div className="flex items-center gap-1.5" title="Clicks">
              <MousePointerClick className="w-4 h-4" />
              <span className="text-xs font-medium">0</span>
            </div>
            <div className="flex items-center gap-1.5" title="Prints">
              <Printer className="w-4 h-4" />
              <span className="text-xs font-medium">0</span>
            </div>
            <div className="flex items-center gap-1.5" title="Downloads">
              <Download className="w-4 h-4" />
              <span className="text-xs font-medium">0</span>
            </div>
            <div className="flex items-center gap-1.5" title="SMS sent">
              <MessageSquareText className="w-4 h-4" />
              <span className="text-xs font-medium">0</span>
            </div>
          </div>

          {/* Narration Row */}
          <div className="flex items-center gap-2 mt-3">
            <span className="text-xs text-gray-600">Narration:</span>
            <span className="text-xs text-gray-900 font-medium">
              {invoice.narration || 'Not set'}
            </span>
            <button
              onClick={handleOpenNarrationModal}
              className="p-0.5 text-gray-500 hover:text-school-primary-navy"
            >
              <SquarePen className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Invoice Card - A4 styled */}
        <div id="printable-invoice" className="bg-white border border-gray-300 print:border-0">
          {/* Invoice Header */}
          <div className="p-4 border-b border-gray-300">
            <div className="flex items-start justify-between">
              {/* Left - School Info with Logo */}
              <div className="flex items-start gap-3">
                {branch?.logo_url ? (
                  <img
                    src={branch.logo_url}
                    alt={branch.name}
                    className="w-20 h-20 object-contain"
                  />
                ) : (
                  <div className="w-20 h-20 bg-gray-100 border border-gray-300 flex items-center justify-center">
                    <School className="w-10 h-10 text-gray-400" />
                  </div>
                )}
                <div>
                  <h2 className="text-sm font-extrabold text-gray-900 uppercase">
                    {branch?.name || invoice.branch_name}
                  </h2>
                  {branch?.address && (
                    <p className="text-[10px] text-gray-600 mt-0.5">{branch.address}</p>
                  )}
                  {branch?.phone && (
                    <p className="text-[10px] text-gray-600">Tel: {branch.phone}</p>
                  )}
                  {branch?.email && (
                    <p className="text-[10px] text-gray-600">{branch.email}</p>
                  )}
                </div>
              </div>

              {/* Right - Invoice Title and Student */}
              <div className="text-right">
                <h1 className="text-base font-extrabold text-gray-900 uppercase">
                  {invoice.status === 'paid' ? (
                    <span className="text-green-600">Paid</span>
                  ) : (
                    <span className="text-red-600">Unpaid</span>
                  )}{' '}
                  Invoice
                </h1>

                {/* Invoice To */}
                <div className="mt-3">
                  <p className="text-[10px] text-gray-500 uppercase">Invoice To</p>
                  <div className="mt-1 inline-flex items-center gap-2 bg-gray-50 border border-gray-200 rounded px-2 py-1.5">
                    {invoice.student_photo ? (
                      <img
                        src={invoice.student_photo}
                        alt={invoice.student_name}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                        <span className="text-xs text-gray-600 font-medium">
                          {invoice.student_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </span>
                      </div>
                    )}
                    <div className="text-left">
                      <p className="text-xs font-medium text-gray-900">
                        {invoice.student_admission_number} {invoice.student_name}
                      </p>
                      <p className="text-[10px] text-gray-500">{invoice.classroom_name}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Invoice Details Row 1: Reference, Invoice Date, Due Date */}
          <div className="px-4 py-3 border-b border-gray-200">
            <div className="grid grid-cols-3 gap-6">
              {/* Reference */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Reference</p>
                <p className="text-xs text-gray-900 mt-0.5">{invoice.reference}</p>
              </div>

              {/* Invoice Date */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Invoice Date</p>
                <p className="text-xs text-gray-900 mt-0.5">{formatDate(invoice.invoice_date)}</p>
              </div>

              {/* Due Date */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Due Date</p>
                <p className="text-xs text-gray-900 mt-0.5">{formatDate(invoice.due_date)}</p>
              </div>
            </div>
          </div>

          {/* Invoice Details Row 2: Classroom, Academic Session, Fee Structure */}
          <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
            <div className="grid grid-cols-3 gap-6">
              {/* Classroom */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Classroom</p>
                <p className="text-xs text-gray-900 mt-0.5">{invoice.classroom_name}</p>
              </div>

              {/* Academic Session */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Academic Session</p>
                <p className="text-xs text-gray-900 mt-0.5">{invoice.academic_session_name}</p>
              </div>

              {/* Fee Structure */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Fee Structure</p>
                <p className="text-xs text-gray-900 mt-0.5">{invoice.fee_structure_name}</p>
              </div>
            </div>
          </div>

          {/* Particulars Section */}
          <div className="p-4">
            <h3 className="text-xs font-semibold text-gray-700 uppercase mb-3">Particulars</h3>

            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-300">
                  <th className="pb-2 text-left font-semibold text-gray-700">Item</th>
                  <th className="pb-2 text-right font-semibold text-gray-700">Rate</th>
                  <th className="pb-2 text-center font-semibold text-gray-700">Qty</th>
                  <th className="pb-2 text-right font-semibold text-gray-700">Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr key={item.id} className="border-b border-gray-100">
                    <td className="py-2">
                      <p className="font-medium text-gray-900">{item.name}</p>
                      {item.description && (
                        <p className="text-[10px] text-gray-500 mt-0.5">{item.description}</p>
                      )}
                      {parseFloat(String(item.discount_value)) > 0 && (
                        <p className="text-[10px] text-red-600 mt-0.5">
                          Discount: {item.discount_type === 'percentage'
                            ? `${item.discount_value}%`
                            : formatCurrency(item.discount_value)}
                          {item.discount_reason && ` (${item.discount_reason})`}
                        </p>
                      )}
                    </td>
                    <td className="py-2 text-right text-gray-700">
                      {formatCurrency(item.rate)}
                    </td>
                    <td className="py-2 text-center text-gray-700">{item.quantity}</td>
                    <td className="py-2 text-right font-medium text-gray-900">
                      {formatCurrency(item.line_total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div className="mt-4 flex justify-end">
              <div className="w-64 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="text-gray-900">{formatCurrency(invoice.subtotal)}</span>
                </div>
                {parseFloat(invoice.discount_amount) > 0 && (
                  <div className="flex justify-between text-red-600">
                    <span>Discount:</span>
                    <span>-{formatCurrency(invoice.discount_amount)}</span>
                  </div>
                )}
                {parseFloat(invoice.tax_amount) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tax:</span>
                    <span className="text-gray-900">{formatCurrency(invoice.tax_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1.5 border-t border-gray-300">
                  <span className="font-semibold text-gray-900">Total:</span>
                  <span className="font-semibold text-gray-900">{formatCurrency(invoice.total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Paid:</span>
                  <span className="text-gray-900">{formatCurrency(invoice.amount_paid)}</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-gray-300 text-sm font-bold">
                  <span>Amount Due:</span>
                  <span className={parseFloat(invoice.balance) > 0 ? 'text-red-600' : 'text-green-600'}>
                    {formatCurrency(invoice.balance)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Note */}
          {invoice.notes && (
            <div className="px-4 pb-4">
              <p className="text-[10px] font-medium text-gray-500 uppercase mb-1">Note</p>
              <p className="text-xs text-gray-600">{invoice.notes}</p>
            </div>
          )}

          {/* Issued By */}
          <div className="px-4 pb-4">
            <p className="text-[10px] text-gray-500">
              Issued by {invoice.created_by_name} on {formatDate(invoice.created_at)}
            </p>
          </div>
        </div>

        {/* Payments / Clearances Section - Below Invoice */}
        <div className="mt-4 bg-white border border-gray-300 rounded-lg no-print">
          <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">
              Payments / Clearances
              {invoice.receipts && invoice.receipts.length > 0 && (
                <span className="ml-2 inline-flex items-center justify-center px-2 py-0.5 text-xs font-medium rounded-full bg-gray-200 text-gray-700">
                  {invoice.receipts.length}
                </span>
              )}
            </h3>
            <span className="text-xs font-semibold text-gray-900">
              Total: {formatCurrency(invoice.amount_paid)}
            </span>
          </div>

          <div className="p-4">
            {invoice.receipts && invoice.receipts.length > 0 ? (
              <div className="space-y-2">
                {invoice.receipts.map((receipt) => (
                  <div
                    key={receipt.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white rounded-lg border border-gray-200 flex items-center justify-center">
                        <ReceiptIcon className="w-5 h-5 text-gray-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-school-primary-navy">{receipt.reference}</p>
                        <p className="text-xs text-gray-500">{formatDate(receipt.payment_date)}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm font-semibold text-gray-900">
                          {formatCurrency(receipt.amount_received)}
                        </p>
                        <p className="text-xs text-gray-500">{receipt.payment_method_name}</p>
                      </div>

                      <button
                        onClick={() => router.push(`/school/finance/receipts/${receipt.id}`)}
                        className="px-3 py-1.5 text-xs bg-school-primary-navy text-white rounded-lg hover:opacity-90"
                      >
                        View
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-500 text-center py-6">
                No payments recorded yet
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Narration Modal */}
      {showNarrationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowNarrationModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Header */}
            <div className="px-5 py-4 bg-[#D0E76A] flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Narration</h2>
              <button
                type="button"
                onClick={() => setShowNarrationModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Invoice Narration
              </label>
              <textarea
                value={tempNarration}
                onChange={(e) => setTempNarration(e.target.value)}
                placeholder="e.g., 2025 Term 3 (8-4-4)"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
              />
            </div>

            {/* Footer */}
            <div className="px-5 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowNarrationModal(false)}
                disabled={savingNarration}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors text-sm disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveNarration}
                disabled={savingNarration}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity text-sm bg-school-primary-navy disabled:opacity-50"
              >
                {savingNarration ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
