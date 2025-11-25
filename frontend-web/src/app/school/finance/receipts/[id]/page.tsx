'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Download, Printer, Mail, MessageSquare, MoreVertical, Edit2, Trash2, DollarSign, CheckCircle, Clock, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { financeService } from '@/lib/financeService';
import { api } from '@/lib/api';
import { useConfirm } from '@/components/ui/confirm-dialog';

interface ReceiptItem {
  id: number;
  invoice: {
    id: number;
    reference: string;
    total: string;
  };
  amount: string;
  is_credit: boolean;
  notes: string;
  created_at: string;
}

interface Receipt {
  id: number;
  reference: string;
  student_name: string;
  student_admission_number: string;
  student_photo?: string;
  amount_received: string;
  amount_cleared: string;
  overpayment: string;
  payment_method_name: string;
  payment_method_account: string;
  payment_reference: string;
  payment_date: string;
  status: 'pending' | 'complete';
  narration: string;
  notes: string;
  branch_name: string;
  created_by_name: string;
  items: ReceiptItem[];
  created_at: string;
  updated_at: string;
}

interface SchoolInfo {
  name: string;
  logo?: string;
  address: string;
  phone: string;
  email: string;
}

interface Invoice {
  id: number;
  reference: string;
  total: string;
  balance: string;
  status: string;
}

// Assign Credit Modal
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
      const data = await financeService.getStudentPendingInvoices(parseInt(receipt.student_name.split('#')[0])); // Extract student ID
      setPendingInvoices(data.invoices || []);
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
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-KE', {
      style: 'decimal',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-[#623CA7] text-white rounded-t-lg">
          <h2 className="text-lg font-semibold">Assign Credit</h2>
          <button onClick={onClose} className="hover:bg-white/10 rounded p-1">
            <span className="text-xl">&times;</span>
          </button>
        </div>

        {loading ? (
          <div className="p-8 flex justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#623CA7]"></div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Available Credit
              </label>
              <div className="px-3 py-2 bg-green-50 border border-green-200 rounded text-green-900 font-semibold">
                KES {formatCurrency(receipt.overpayment)}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Select Invoice *
              </label>
              <select
                value={formData.invoice_id}
                onChange={(e) => {
                  const invoice = pendingInvoices.find(inv => inv.id === parseInt(e.target.value));
                  setFormData({
                    invoice_id: e.target.value,
                    amount: invoice ? Math.min(parseFloat(receipt.overpayment), parseFloat(invoice.balance)).toString() : '0',
                  });
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-[#623CA7]"
                required
              >
                <option value="">-- Select Invoice --</option>
                {pendingInvoices.map((invoice) => (
                  <option key={invoice.id} value={invoice.id}>
                    {invoice.reference} (Balance: KES {formatCurrency(invoice.balance)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Amount to Assign *
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-[#623CA7]"
                required
              />
            </div>

            {pendingInvoices.length === 0 && (
              <div className="p-3 bg-blue-50 rounded border border-blue-200">
                <p className="text-sm text-blue-700">
                  ✓ No pending invoices for this student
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
                className="flex-1 px-3 py-2 text-sm bg-[#623CA7] text-white rounded hover:bg-[#4F2F87] disabled:opacity-50"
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

export default function ReceiptDetailPage() {
  const params = useParams();
  const router = useRouter();
  const receiptId = params.id as string;
  const confirm = useConfirm();

  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [schoolInfo, setSchoolInfo] = useState<SchoolInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [showActions, setShowActions] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);

  useEffect(() => {
    fetchReceipt();
    fetchSchoolInfo();
  }, [receiptId]);

  const fetchReceipt = async () => {
    try {
      setLoading(true);
      const data = await financeService.getReceipt(parseInt(receiptId));
      // Transform the receipt items to match the expected interface
      const transformedData = {
        ...data,
        items: data.items.map(item => ({
          ...item,
          invoice: typeof item.invoice === 'number' 
            ? { id: item.invoice, reference: '', total: '0' }
            : item.invoice
        }))
      };
      setReceipt(transformedData);
    } catch (error) {
      toast.error('Failed to load receipt');
      router.push('/school/finance/receipts');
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
      complete: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
    };
    return badges[status as keyof typeof badges] || 'bg-gray-100 text-gray-800';
  };

  const getStatusIcon = (status: string) => {
    return status === 'complete' 
      ? <CheckCircle className="w-4 h-4 text-green-600" />
      : <Clock className="w-4 h-4 text-yellow-600" />;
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
      title: 'Delete Receipt',
      message: 'Are you sure you want to delete this receipt?',
      confirmText: 'Delete',
      variant: 'danger',
    });

    if (!confirmed) return;

    try {
      await api.delete(`/api/school/finance/receipts/${receiptId}/`);
      toast.success('Receipt deleted successfully');
      router.push('/school/finance/receipts');
    } catch (error) {
      toast.error('Failed to delete receipt');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#623CA7]"></div>
      </div>
    );
  }

  if (!receipt) {
    return null;
  }

  const hasOverpayment = parseFloat(receipt.overpayment) > 0;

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
            {hasOverpayment && (
              <button
                onClick={() => setShowAssignModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#623CA7] text-white text-sm rounded hover:bg-[#4F2F87]"
              >
                <DollarSign className="w-4 h-4" />
                Assign Credit
              </button>
            )}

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
                      router.push(`/school/finance/receipts/${receiptId}/edit`);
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

      {/* Receipt Container - A4 Portrait */}
      <div className="max-w-4xl mx-auto bg-white shadow-sm print:shadow-none print:max-w-full">
        {/* Header */}
        <div className="border-b border-gray-200 px-6 py-3">
          <div className="flex items-start justify-between">
            <h1 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              Receipt #{receipt.reference}
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded ${getStatusBadge(receipt.status)}`}>
                {getStatusIcon(receipt.status)}
                {receipt.status.toUpperCase()}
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
                <Printer className="w-3.5 h-3.5" />
                <span>0</span>
              </div>
            </div>
          </div>

          {receipt.narration && (
            <div className="mt-2">
              <span className="text-xs font-medium text-gray-700">Narration: </span>
              <span className="text-xs text-gray-600">{receipt.narration}</span>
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
              {schoolInfo?.name || receipt.branch_name}
            </h2>
            <p className="text-xs text-gray-600 mt-0.5">{schoolInfo?.address}</p>
            <p className="text-xs text-gray-600">{schoolInfo?.phone}</p>
            <p className="text-xs text-gray-600">{schoolInfo?.email}</p>
            <button className="text-xs text-blue-600 hover:underline mt-0.5">
              Update Contact
            </button>
          </div>

          {/* Receipt To - Right */}
          <div className="text-right">
            <h3 className="text-base font-bold text-gray-900">
              <span className={receipt.status === 'complete' ? 'text-green-600' : 'text-yellow-600'}>
                {receipt.status === 'complete' ? 'COMPLETE' : 'PENDING'}
              </span> RECEIPT
            </h3>
            <div className="mt-2">
              <p className="text-xs text-gray-500">Receipt For</p>
              <p className="text-sm font-semibold text-gray-900">{receipt.student_name}</p>
              <p className="text-xs text-gray-600">Admission # {receipt.student_admission_number}</p>
            </div>
          </div>
        </div>

        {/* Receipt Details - Compact Grid */}
        <div className="grid grid-cols-3 gap-x-6 gap-y-2 px-6 py-3 bg-gray-50 text-xs">
          <div>
            <span className="text-gray-600">Reference</span>
            <p className="font-medium text-gray-900">{receipt.reference}</p>
          </div>
          <div>
            <span className="text-gray-600">Payment Date</span>
            <p className="font-medium text-blue-600">{formatDate(receipt.payment_date)}</p>
          </div>
          <div>
            <span className="text-gray-600">Payment Method</span>
            <p className="font-medium text-gray-900">{receipt.payment_method_name}</p>
          </div>
          <div>
            <span className="text-gray-600">Account</span>
            <p className="font-medium text-gray-900">{receipt.payment_method_account || 'N/A'}</p>
          </div>
          <div>
            <span className="text-gray-600">Payment Reference</span>
            <p className="font-medium text-gray-900">{receipt.payment_reference || 'N/A'}</p>
          </div>
          <div>
            <span className="text-gray-600">Created By</span>
            <p className="font-medium text-gray-900">{receipt.created_by_name}</p>
          </div>
        </div>

        {/* Payment Summary */}
        <div className="px-6 py-4">
          <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg p-4">
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-gray-600 text-xs mb-1">Amount Received</p>
                <p className="text-xl font-bold text-green-700">
                  KES {formatCurrency(receipt.amount_received)}
                </p>
              </div>
              <div>
                <p className="text-gray-600 text-xs mb-1">Amount Cleared</p>
                <p className="text-xl font-semibold text-blue-700">
                  KES {formatCurrency(receipt.amount_cleared)}
                </p>
              </div>
              <div>
                <p className="text-gray-600 text-xs mb-1">Overpayment/Credit</p>
                <p className={`text-xl font-semibold ${hasOverpayment ? 'text-purple-700' : 'text-gray-700'}`}>
                  KES {formatCurrency(receipt.overpayment)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Allocated Invoices Section */}
        <div className="border-t border-gray-200 px-6 py-4">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">
            Invoice Allocations
            {receipt.items.length > 0 && (
              <span className="ml-2 inline-flex items-center justify-center w-5 h-5 text-xs font-medium rounded-full bg-gray-200 text-gray-700">
                {receipt.items.length}
              </span>
            )}
          </h3>

          {receipt.items && receipt.items.length > 0 ? (
            <div className="space-y-2">
              {receipt.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded border border-gray-200"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded border border-gray-200 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-gray-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-blue-600">{String(item.invoice.reference)}</p>
                      <p className="text-xs text-gray-500">
                        Invoice Total: KES {formatCurrency(String(item.invoice.total))}
                      </p>
                      {item.is_credit && (
                        <span className="inline-block mt-1 px-2 py-0.5 text-xs bg-purple-100 text-purple-700 rounded">
                          Credit Applied
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">
                        KES {formatCurrency(item.amount)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatDate(item.created_at)}
                      </p>
                    </div>

                    <button
                      onClick={() => router.push(`/school/finance/invoices/${String(item.invoice.id)}`)}
                      className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700"
                    >
                      View
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 bg-gray-50 rounded border border-gray-200">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-500">No invoices allocated yet</p>
              {hasOverpayment && (
                <button
                  onClick={() => setShowAssignModal(true)}
                  className="mt-3 text-sm text-[#623CA7] hover:underline"
                >
                  Assign credit to an invoice
                </button>
              )}
            </div>
          )}
        </div>

        {/* Notes */}
        {receipt.notes && (
          <div className="px-6 pb-4">
            <p className="text-xs font-medium text-gray-700">Notes</p>
            <p className="text-xs text-gray-600 mt-1">{receipt.notes}</p>
          </div>
        )}

        {/* Issued By */}
        <div className="px-6 pb-4">
          <p className="text-xs text-gray-600">
            Issued by {receipt.created_by_name} on {formatDate(receipt.created_at)}
          </p>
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
    </div>
  );
}