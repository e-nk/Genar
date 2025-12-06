'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  X,
  Plus,
  SquarePen,
  School,
  FileText,
  Trash2,
  Check,
  Info,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { financeService } from '@/lib/financeService';
import { api } from '@/lib/api';

interface Student {
  id: number;
  first_name: string;
  last_name: string;
  admission_number: string;
  profile_picture?: string;
  current_class: number;
  classroom_name: string;
  available_credit?: string;
}

interface PaymentMethod {
  id: number;
  name: string;
  account_name: string;
  is_default: boolean;
  requires_reference: boolean;
}

interface Account {
  id: number;
  name: string;
  code: string;
  account_type_name: string;
}

interface Invoice {
  id: number;
  reference: string;
  invoice_date: string;
  due_date: string;
  total: string;
  amount_paid: string;
  balance: string;
  status: string;
  academic_session_name: string;
}

interface InvoiceAssignment {
  invoice_id: number;
  amount: string;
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

export default function AddReceiptPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedInvoiceId = searchParams.get('invoice');

  const [submitting, setSubmitting] = useState(false);

  // Branch info
  const [branch, setBranch] = useState<Branch | null>(null);

  // Student Selection
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Payment Methods & Accounts
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);

  // Payment Information Modal
  const [showPaymentInfoModal, setShowPaymentInfoModal] = useState(false);

  // Student Invoices
  const [pendingInvoices, setPendingInvoices] = useState<Invoice[]>([]);
  const [loadingInvoices, setLoadingInvoices] = useState(false);

  const [availableCredit, setAvailableCredit] = useState<number>(0);

  // Form Data
  const [formData, setFormData] = useState({
    amount_received: '',
    payment_method: '',
    account: '',
    payment_reference: '',
    payment_date: new Date().toISOString().split('T')[0],
    narration: 'Fees',
    notes: '',
  });

  // Invoice Assignments
  const [assignments, setAssignments] = useState<InvoiceAssignment[]>([]);

  useEffect(() => {
    fetchBranchInfo();
    fetchPaymentMethods();
    fetchAccounts();
  }, []);

  useEffect(() => {
    if (studentSearchTerm.length >= 3) {
      searchStudents();
    }
  }, [studentSearchTerm]);

  useEffect(() => {
    if (selectedStudent) {
      fetchStudentInvoices();
    }
  }, [selectedStudent]);

  useEffect(() => {
    // Auto-assign amounts when amount received changes
    if (formData.amount_received && pendingInvoices.length > 0 && assignments.length === 0) {
      autoAssignAmounts();
    }
  }, [formData.amount_received, pendingInvoices]);

  useEffect(() => {
    // If preselected invoice, load it
    if (preselectedInvoiceId) {
      loadPreselectedInvoice(parseInt(preselectedInvoiceId));
    }
  }, [preselectedInvoiceId]);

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

  const fetchPaymentMethods = async () => {
    try {
      const data = await financeService.getPaymentMethods({ is_active: true });
      setPaymentMethods(data);

      // Set default payment method
      const defaultMethod = data.find((m: PaymentMethod) => m.is_default);
      if (defaultMethod) {
        setFormData((prev) => ({ ...prev, payment_method: String(defaultMethod.id) }));
      }
    } catch (error) {
      toast.error('Failed to load payment methods');
    }
  };

  const fetchAccounts = async () => {
    try {
      const data = await api.get<{ results: Account[] }>('/api/school/finance/accounts/?is_active=true');
      setAccounts(data.results || []);
    } catch (error) {
      console.error('Failed to load accounts');
    }
  };

  const searchStudents = async () => {
    try {
      const data = await api.get<{ students: Student[]; count: number }>(
        `/api/school/students/?search=${studentSearchTerm}&is_active=true`
      );
      setStudents(data.students || []);
    } catch (error) {
      toast.error('Failed to search students');
      setStudents([]);
    }
  };

  const fetchStudentInvoices = async () => {
    if (!selectedStudent) return;

    try {
      setLoadingInvoices(true);

      const data = await financeService.getStudentPendingInvoices(selectedStudent.id);
      setPendingInvoices(data.invoices || []);

      // Set available credit
      setAvailableCredit(parseFloat(data.available_credit || '0'));

      // Auto-assign if only one invoice
      if (data.invoices.length === 1 && formData.amount_received) {
        const amount = parseFloat(formData.amount_received);
        const balance = parseFloat(data.invoices[0].balance);
        setAssignments([{
          invoice_id: data.invoices[0].id,
          amount: Math.min(amount, balance).toString(),
        }]);
      }
    } catch (error) {
      console.error('Failed to load student invoices:', error);
      toast.error('Failed to load student invoices');
      setPendingInvoices([]);
      setAvailableCredit(0);
    } finally {
      setLoadingInvoices(false);
    }
  };

  const loadPreselectedInvoice = async (invoiceId: number) => {
    try {
      const invoice = await financeService.getInvoice(invoiceId);

      setSelectedStudent({
        id: invoice.student,
        first_name: invoice.student_name.split(' ')[0],
        last_name: invoice.student_name.split(' ').slice(1).join(' '),
        admission_number: invoice.student_admission_number,
        profile_picture: invoice.student_photo,
        current_class: invoice.classroom,
        classroom_name: invoice.classroom_name,
      });
    } catch (error) {
      toast.error('Failed to load invoice');
    }
  };

  const autoAssignAmounts = () => {
    const amountReceived = parseFloat(formData.amount_received);
    if (isNaN(amountReceived) || amountReceived <= 0) return;

    let remaining = amountReceived;
    const newAssignments: InvoiceAssignment[] = [];

    // Assign to invoices in order (oldest first)
    for (const invoice of pendingInvoices) {
      if (remaining <= 0) break;

      const balance = parseFloat(invoice.balance);
      const amountToAssign = Math.min(remaining, balance);

      newAssignments.push({
        invoice_id: invoice.id,
        amount: amountToAssign.toFixed(2),
      });

      remaining -= amountToAssign;
    }

    setAssignments(newAssignments);
  };

  const handleSelectStudent = (student: Student) => {
    setSelectedStudent(student);
    setShowStudentModal(false);
    setStudentSearchTerm('');
    setStudents([]);
  };

  const handleAddAssignment = () => {
    if (pendingInvoices.length === 0) {
      toast.error('No pending invoices available');
      return;
    }

    setAssignments([
      ...assignments,
      { invoice_id: pendingInvoices[0].id, amount: '0' },
    ]);
  };

  const handleRemoveAssignment = (index: number) => {
    setAssignments(assignments.filter((_, i) => i !== index));
  };

  const handleAssignmentChange = (
    index: number,
    field: keyof InvoiceAssignment,
    value: any
  ) => {
    const updated = [...assignments];
    updated[index] = { ...updated[index], [field]: value };
    setAssignments(updated);
  };

  const calculateTotalAssigned = () => {
    return assignments.reduce((sum, assignment) => {
      return sum + (parseFloat(assignment.amount) || 0);
    }, 0);
  };

  const calculateUnassigned = () => {
    const received = parseFloat(formData.amount_received) || 0;
    const assigned = calculateTotalAssigned();
    return received - assigned;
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

  const handleSubmit = async () => {
    // Validation
    if (!selectedStudent) {
      toast.error('Please select a student');
      return;
    }

    if (!formData.amount_received || parseFloat(formData.amount_received) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (!formData.payment_method) {
      toast.error('Please select a payment method');
      return;
    }

    // Check if payment method requires reference
    const selectedMethod = paymentMethods.find(
      (m) => m.id === parseInt(formData.payment_method)
    );
    if (selectedMethod?.requires_reference && !formData.payment_reference) {
      toast.error(`Payment reference is required for ${selectedMethod.name}`);
      return;
    }

    // Validate assignments
    const totalAssigned = calculateTotalAssigned();
    const amountReceived = parseFloat(formData.amount_received);

    if (totalAssigned > amountReceived) {
      toast.error('Total assigned amount cannot exceed amount received');
      return;
    }

    try {
      setSubmitting(true);

      await financeService.createReceipt({
        student: selectedStudent.id,
        amount_received: parseFloat(formData.amount_received),
        payment_method: parseInt(formData.payment_method),
        payment_reference: formData.payment_reference,
        narration: formData.narration,
        notes: formData.notes,
        invoice_assignments: assignments.map((a) => ({
          invoice_id: a.invoice_id,
          amount: parseFloat(a.amount),
        })),
      });

      toast.success('Receipt created successfully');
      router.push('/school/finance/receipts');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create receipt');
    } finally {
      setSubmitting(false);
    }
  };

  const unassignedAmount = calculateUnassigned();
  const selectedPaymentMethod = paymentMethods.find(m => m.id === parseInt(formData.payment_method));

  return (
    <>
      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-receipt,
          #printable-receipt * {
            visibility: visible;
          }
          #printable-receipt {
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
        <div className="flex items-center justify-between mb-3 no-print">
          <h1 className="text-xl font-bold text-gray-900">Add Receipt</h1>
          <div className="flex items-center gap-1">
            <span className="text-xs text-gray-600">Narration:</span>
            <span className="text-xs text-gray-900 font-medium">
              {formData.narration || 'Fees'}
            </span>
          </div>
        </div>

        {/* Receipt Card - A4 styled */}
        <div id="printable-receipt" className="bg-white border border-gray-300 print:border-0">
          {/* Receipt Header */}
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
                    {branch?.name || 'School Name'}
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

              {/* Right - Receipt Title and Student Selection */}
              <div className="text-right">
                <h1 className="text-base font-extrabold text-gray-900 uppercase">
                  Receipt
                </h1>

                {/* Receipt To */}
                <div className="mt-3">
                  <p className="text-[10px] text-gray-500 uppercase">Receipt To</p>
                  {selectedStudent ? (
                    <div className="mt-1 inline-flex items-center gap-2 bg-gray-50 border border-gray-200 rounded px-2 py-1.5">
                      {selectedStudent.profile_picture ? (
                        <img
                          src={selectedStudent.profile_picture}
                          alt={`${selectedStudent.first_name} ${selectedStudent.last_name}`}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                          <span className="text-xs text-gray-600 font-medium">
                            {selectedStudent.first_name[0]}{selectedStudent.last_name[0]}
                          </span>
                        </div>
                      )}
                      <div className="text-left">
                        <p className="text-xs font-medium text-gray-900">
                          {selectedStudent.admission_number} {selectedStudent.first_name} {selectedStudent.last_name}
                        </p>
                        <p className="text-[10px] text-gray-500">{selectedStudent.classroom_name}</p>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedStudent(null);
                          setPendingInvoices([]);
                          setAssignments([]);
                          setAvailableCredit(0);
                        }}
                        className="p-0.5 text-gray-400 hover:text-red-600 no-print"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowStudentModal(true)}
                      className="mt-1 flex items-center gap-1 text-xs text-school-primary-navy hover:underline font-medium"
                    >
                      Select
                      <SquarePen className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Receipt Details Row 1: Reference, Amount Received */}
          <div className="px-4 py-3 border-b border-gray-200">
            <div className="grid grid-cols-3 gap-6">
              {/* Reference */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Reference</p>
                <p className="text-xs text-gray-400 mt-0.5">Auto-generated</p>
              </div>

              {/* Payment Date */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Payment Date</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-xs text-gray-900">
                    {formData.payment_date ? new Date(formData.payment_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Select'}
                  </span>
                  <button
                    onClick={() => {
                      const input = document.getElementById('payment-date-input') as HTMLInputElement;
                      input?.showPicker();
                    }}
                    className="p-0.5 text-gray-500 hover:text-school-primary-navy no-print"
                  >
                    <SquarePen className="w-3 h-3" />
                  </button>
                  <input
                    id="payment-date-input"
                    type="date"
                    value={formData.payment_date}
                    onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
                    className="sr-only"
                  />
                </div>
              </div>

              {/* Amount Received */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Amount Received</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-xs text-gray-900 font-semibold">
                    {formData.amount_received ? formatCurrency(parseFloat(formData.amount_received)) : 'KES 0'}
                  </span>
                  <button
                    onClick={() => setShowPaymentInfoModal(true)}
                    className="p-0.5 text-gray-500 hover:text-school-primary-navy no-print"
                    disabled={!selectedStudent}
                  >
                    <SquarePen className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Receipt Details Row 2: Payment Method, Payment Ref, Account */}
          <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
            <div className="grid grid-cols-3 gap-6">
              {/* Payment Method */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Payment Method</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-xs text-gray-900">
                    {selectedPaymentMethod ? selectedPaymentMethod.name : 'Select'}
                  </span>
                  <button
                    onClick={() => setShowPaymentInfoModal(true)}
                    className="p-0.5 text-gray-500 hover:text-school-primary-navy no-print"
                    disabled={!selectedStudent}
                  >
                    <SquarePen className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Payment Reference */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Payment Reference</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-xs text-gray-900">
                    {formData.payment_reference || '-'}
                  </span>
                  <button
                    onClick={() => setShowPaymentInfoModal(true)}
                    className="p-0.5 text-gray-500 hover:text-school-primary-navy no-print"
                    disabled={!selectedStudent}
                  >
                    <SquarePen className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Account */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Account</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-xs text-gray-900">
                    {formData.account ? accounts.find(a => a.id === parseInt(formData.account))?.name : selectedPaymentMethod?.account_name || 'Select'}
                  </span>
                  <button
                    onClick={() => setShowPaymentInfoModal(true)}
                    className="p-0.5 text-gray-500 hover:text-school-primary-navy no-print"
                    disabled={!selectedStudent}
                  >
                    <SquarePen className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Available Credit Banner */}
          {selectedStudent && availableCredit > 0 && (
            <div className="mx-4 mt-4 p-3 bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg no-print">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-purple-700">Available Credit/Overpayment</p>
                  <p className="text-lg font-bold text-purple-900">{formatCurrency(availableCredit)}</p>
                </div>
                <button
                  onClick={() => {
                    // Auto-apply credit to pending invoices
                    if (pendingInvoices.length > 0) {
                      let remainingCredit = availableCredit;
                      const creditAssignments: InvoiceAssignment[] = [];

                      for (const invoice of pendingInvoices) {
                        if (remainingCredit <= 0) break;

                        const balance = parseFloat(invoice.balance);
                        const amountToAssign = Math.min(remainingCredit, balance);

                        creditAssignments.push({
                          invoice_id: invoice.id,
                          amount: amountToAssign.toFixed(2),
                        });

                        remainingCredit -= amountToAssign;
                      }

                      setAssignments(creditAssignments);
                      setFormData(prev => ({
                        ...prev,
                        amount_received: '0',
                        narration: 'Credit/Overpayment applied'
                      }));
                      toast.success('Credit applied to invoices');
                    }
                  }}
                  className="px-3 py-1.5 text-xs bg-purple-600 text-white rounded hover:bg-purple-700"
                >
                  Apply Credit
                </button>
              </div>
            </div>
          )}

          {/* Particulars Section */}
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-gray-700 uppercase">Particulars</h3>
              {selectedStudent && pendingInvoices.length > 0 && (
                <button
                  onClick={handleAddAssignment}
                  className="flex items-center gap-1 px-2 py-1 text-xs bg-school-primary-navy text-white rounded hover:opacity-90 no-print"
                >
                  <Plus className="w-3 h-3" />
                  Add Allocation
                </button>
              )}
            </div>

            {!selectedStudent ? (
              <div className="text-center py-8 text-gray-400">
                <FileText className="w-8 h-8 mx-auto mb-2" />
                <p className="text-xs">Select a student to view pending invoices</p>
                <button
                  onClick={() => setShowStudentModal(true)}
                  className="mt-2 text-xs text-school-primary-navy hover:underline font-medium"
                >
                  Select Student
                </button>
              </div>
            ) : loadingInvoices ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-navy"></div>
              </div>
            ) : pendingInvoices.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded border border-gray-200">
                <Check className="w-8 h-8 mx-auto mb-2 text-green-500" />
                <p className="text-sm text-gray-600">No pending invoices for this student</p>
              </div>
            ) : (
              <>
                {/* Assignments Table */}
                {assignments.length > 0 && (
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-300">
                        <th className="pb-2 text-left font-semibold text-gray-700">Invoice</th>
                        <th className="pb-2 text-right font-semibold text-gray-700">Balance</th>
                        <th className="pb-2 text-right font-semibold text-gray-700">Amount</th>
                        <th className="pb-2 text-center font-semibold text-gray-700 no-print w-16"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.map((assignment, index) => {
                        const invoice = pendingInvoices.find(
                          (inv) => inv.id === assignment.invoice_id
                        );
                        return (
                          <tr key={index} className="border-b border-gray-100">
                            <td className="py-2">
                              <select
                                value={assignment.invoice_id}
                                onChange={(e) =>
                                  handleAssignmentChange(
                                    index,
                                    'invoice_id',
                                    parseInt(e.target.value)
                                  )
                                }
                                className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                              >
                                {pendingInvoices.map((inv) => (
                                  <option key={inv.id} value={inv.id}>
                                    {inv.reference} - {inv.academic_session_name}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-2 text-right text-gray-700">
                              {invoice && formatCurrency(invoice.balance)}
                            </td>
                            <td className="py-2 text-right">
                              <input
                                type="number"
                                step="0.01"
                                value={assignment.amount}
                                onChange={(e) =>
                                  handleAssignmentChange(
                                    index,
                                    'amount',
                                    e.target.value
                                  )
                                }
                                className="w-28 px-2 py-1.5 text-xs border border-gray-300 rounded text-right focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                              />
                            </td>
                            <td className="py-2 text-center no-print">
                              <button
                                onClick={() => handleRemoveAssignment(index)}
                                className="p-1 text-gray-400 hover:text-red-600"
                                title="Remove"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}

                {/* Summary */}
                <div className="mt-4 flex justify-end">
                  <div className="w-64 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Amount Received:</span>
                      <span className="text-gray-900 font-medium">
                        {formatCurrency(formData.amount_received || 0)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Amount Allocated:</span>
                      <span className="text-gray-900 font-medium">
                        {formatCurrency(calculateTotalAssigned())}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1.5 border-t border-gray-300 text-sm font-bold">
                      <span>Unallocated:</span>
                      <span
                        className={
                          unassignedAmount > 0
                            ? 'text-purple-600'
                            : unassignedAmount < 0
                              ? 'text-red-600'
                              : 'text-green-600'
                        }
                      >
                        {formatCurrency(unassignedAmount)}
                      </span>
                    </div>
                    {unassignedAmount > 0 && (
                      <div className="flex items-center text-[10px] text-purple-600">
                        <Info className="w-3.5 h-3.5 mr-1" />
                        <span>Unallocated amount will be kept as credit</span>
                      </div>
                    )}

                    {unassignedAmount < 0 && (
                      <div className="flex items-center text-[10px] text-red-600">
                        <AlertTriangle className="w-3.5 h-3.5 mr-1" />
                        <span>Allocated exceeds received</span>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Note Section */}
          <div className="px-4 pb-4">
            <label className="block text-[10px] font-medium text-gray-500 uppercase mb-1">Note</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Add a note to this receipt..."
              rows={2}
              className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy resize-none"
              disabled={!selectedStudent}
            />
          </div>

          {/* Actions - Hidden on print */}
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-end gap-2 no-print">
            <button
              onClick={() => router.back()}
              className="px-4 py-1.5 text-xs border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={
                submitting ||
                !selectedStudent ||
                !formData.amount_received ||
                !formData.payment_method ||
                unassignedAmount < 0
              }
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs bg-school-primary-navy text-white rounded hover:opacity-90 disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              {submitting ? 'Saving...' : 'Save Receipt'}
            </button>
          </div>
        </div>
      </div>

      {/* Select Student Modal */}
      {showStudentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowStudentModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Header */}
            <div className="px-5 py-4 bg-[#D0E76A] flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Select Student</h2>
              <button
                type="button"
                onClick={() => setShowStudentModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search by name or admission number..."
                  value={studentSearchTerm}
                  onChange={(e) => setStudentSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  autoFocus
                />
              </div>

              <div className="mt-3 max-h-64 overflow-y-auto">
                {students.length > 0 ? (
                  students.map((student) => (
                    <button
                      key={student.id}
                      onClick={() => handleSelectStudent(student)}
                      className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 text-left rounded-lg"
                    >
                      {student.profile_picture ? (
                        <img
                          src={student.profile_picture}
                          alt={`${student.first_name} ${student.last_name}`}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                          <span className="text-sm text-gray-600 font-medium">
                            {student.first_name[0]}{student.last_name[0]}
                          </span>
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {student.admission_number} {student.first_name} {student.last_name}
                        </p>
                        <p className="text-xs text-gray-500">{student.classroom_name}</p>
                      </div>
                    </button>
                  ))
                ) : studentSearchTerm.length >= 3 ? (
                  <p className="p-4 text-sm text-gray-500 text-center">No students found</p>
                ) : (
                  <p className="p-4 text-sm text-gray-500 text-center">
                    Enter at least 3 characters to search
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Information Modal */}
      {showPaymentInfoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowPaymentInfoModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Header */}
            <div className="px-5 py-4 bg-[#D0E76A] flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Payment Information</h2>
              <button
                type="button"
                onClick={() => setShowPaymentInfoModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5 space-y-4">
              {/* Amount */}
              <div>
                <label className="block text-xs font-medium text-gray-500 uppercase mb-1.5">
                  Amount Received *
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.amount_received}
                  onChange={(e) => setFormData({ ...formData, amount_received: e.target.value })}
                  placeholder="0.00"
                  className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                />
              </div>

              {/* Account */}
              <div>
                <label className="block text-xs font-medium text-gray-500 uppercase mb-1.5">
                  Account
                </label>
                <select
                  value={formData.account}
                  onChange={(e) => setFormData({ ...formData, account: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy bg-white"
                >
                  <option value="">-- Select Account --</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.code} - {account.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-medium text-gray-500 uppercase mb-1.5">
                  Payment Method *
                </label>
                <select
                  value={formData.payment_method}
                  onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy bg-white"
                >
                  <option value="">-- Select Method --</option>
                  {paymentMethods.map((method) => (
                    <option key={method.id} value={method.id}>
                      {method.name} - {method.account_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Payment Reference */}
              <div>
                <label className="block text-xs font-medium text-gray-500 uppercase mb-1.5">
                  Payment Reference
                  {paymentMethods.find(m => m.id === parseInt(formData.payment_method))?.requires_reference && ' *'}
                </label>
                <input
                  type="text"
                  value={formData.payment_reference}
                  onChange={(e) => setFormData({ ...formData, payment_reference: e.target.value })}
                  placeholder="e.g., Cheque/M-Pesa code"
                  className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowPaymentInfoModal(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setShowPaymentInfoModal(false)}
                disabled={!formData.amount_received || !formData.payment_method}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity text-sm bg-school-primary-navy disabled:opacity-50"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
