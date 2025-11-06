'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Search, X, Plus, Trash2,Info, AlertTriangle  } from 'lucide-react';
import { toast } from 'sonner';
import { financeService } from '@/lib/financeService';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';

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

interface SchoolInfo {
  name: string;
  logo?: string;
  address: string;
  phone: string;
  email: string;
}

export default function CreateReceiptPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedInvoiceId = searchParams.get('invoice');

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // School info
  const [schoolInfo, setSchoolInfo] = useState<SchoolInfo | null>(null);

  // Student Selection
  const [showStudentSearch, setShowStudentSearch] = useState(false);
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Payment Methods
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);

  // Student Invoices
  const [pendingInvoices, setPendingInvoices] = useState<Invoice[]>([]);
  const [loadingInvoices, setLoadingInvoices] = useState(false);

	const [availableCredit, setAvailableCredit] = useState<number>(0);

  // Form Data
  const [formData, setFormData] = useState({
    amount_received: '',
    payment_method: '',
    payment_reference: '',
    payment_date: new Date().toISOString().split('T')[0],
    narration: '',
    notes: '',
  });

  // Invoice Assignments
  const [assignments, setAssignments] = useState<InvoiceAssignment[]>([]);

  useEffect(() => {
    fetchSchoolInfo();
    fetchPaymentMethods();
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
    
    // ⭐ SET AVAILABLE CREDIT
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

			// ⭐ Fix: Use correct field names
			setSelectedStudent({
				id: invoice.student,  // ✅ Changed from invoice.student_id
				first_name: invoice.student_name.split(' ')[0],
				last_name: invoice.student_name.split(' ').slice(1).join(' '),
				admission_number: invoice.student_admission_number,
				profile_picture: invoice.student_photo,
				current_class: invoice.classroom,  // ✅ Changed from invoice.classroom_id
				classroom_name: invoice.classroom_name,
			});

			// This will trigger fetchStudentInvoices via useEffect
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

  return (
    <A4Container>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {/* Header */}
        <div className="grid grid-cols-3 gap-4 p-6 border-b border-gray-200">
          {/* Left: Logo */}
          <div className="flex items-start">
            {schoolInfo?.logo ? (
              <img
                src={schoolInfo.logo}
                alt="School Logo"
                className="h-20 w-20 object-contain"
              />
            ) : (
              <div className="h-20 w-20 bg-gray-200 rounded flex items-center justify-center">
                <span className="text-gray-500 text-xs">Logo</span>
              </div>
            )}
          </div>

          {/* Center: School Info */}
          <div className="text-center">
            <h2 className="text-lg font-bold text-gray-900 uppercase">
              {schoolInfo?.name || 'School Name'}
            </h2>
            <p className="text-sm text-gray-600 mt-1">{schoolInfo?.address}</p>
            <p className="text-sm text-gray-600">{schoolInfo?.phone}</p>
            <p className="text-sm text-gray-600">{schoolInfo?.email}</p>
            <button className="text-xs text-blue-600 hover:underline mt-1">
              Update Contact
            </button>
          </div>

          {/* Right: Receipt To / Student Selection */}
          <div className="text-right">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">RECEIPT</h1>

            {selectedStudent ? (
              <div className="text-left inline-block">
                <p className="text-xs text-gray-500 mb-1">Receipt For</p>
                <div className="flex items-center gap-2 mb-1">
                  {selectedStudent.profile_picture ? (
                    <img
                      src={selectedStudent.profile_picture}
                      alt={`${selectedStudent.first_name} ${selectedStudent.last_name}`}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                      <span className="text-gray-600 text-sm font-medium">
                        {selectedStudent.first_name[0]}
                        {selectedStudent.last_name[0]}
                      </span>
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-sm text-blue-600 cursor-pointer hover:underline">
                      {selectedStudent.first_name} {selectedStudent.last_name}
                    </p>
                    <p className="text-xs text-gray-500">
                      Admission # {selectedStudent.admission_number}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedStudent(null);
                      setPendingInvoices([]);
                      setAssignments([]);
                    }}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative inline-block text-left">
                <p className="text-xs text-gray-500 mb-1">Receipt For</p>
                <button
                  onClick={() => setShowStudentSearch(!showStudentSearch)}
                  className="text-blue-600 hover:underline text-sm font-medium"
                >
                  Select Student
                </button>

                {showStudentSearch && (
                  <div className="absolute right-0 mt-1 w-80 bg-white border border-gray-300 rounded-lg shadow-lg z-10">
                    <div className="p-3 border-b border-gray-200">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                          type="text"
                          placeholder="Search by name or admission number..."
                          value={studentSearchTerm}
                          onChange={(e) => setStudentSearchTerm(e.target.value)}
                          className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-[#623CA7]"
                          autoFocus
                        />
                      </div>
                    </div>

                    <div className="max-h-64 overflow-y-auto">
                      {students.length > 0 ? (
                        students.map((student) => (
                          <button
                            key={student.id}
                            onClick={() => {
                              setSelectedStudent(student);
                              setShowStudentSearch(false);
                              setStudentSearchTerm('');
                            }}
                            className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 text-left"
                          >
                            {student.profile_picture ? (
                              <img
                                src={student.profile_picture}
                                alt={`${student.first_name} ${student.last_name}`}
                                className="w-8 h-8 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                                <span className="text-xs text-gray-600 font-medium">
                                  {student.first_name[0]}
                                  {student.last_name[0]}
                                </span>
                              </div>
                            )}
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                {student.first_name} {student.last_name}
                              </p>
                              <p className="text-xs text-gray-500">
                                {student.admission_number}
                              </p>
                            </div>
                          </button>
                        ))
                      ) : studentSearchTerm.length >= 3 ? (
                        <p className="p-4 text-sm text-gray-500 text-center">
                          No students found
                        </p>
                      ) : (
                        <p className="p-4 text-sm text-gray-500 text-center">
                          Enter at least 3 characters to search
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

				{selectedStudent && availableCredit > 0 && (
					<div className="mx-6 mt-4 p-3 bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg">
						<div className="flex items-center justify-between">
							<div>
								<p className="text-xs font-medium text-purple-700">Available Credit/Overpayment</p>
								<p className="text-xl font-bold text-purple-900">KES {formatCurrency(availableCredit)}</p>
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
											amount_received: '0',  // No new payment needed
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

        {/* Payment Details Section */}
        <div className="p-6 border-b border-gray-200">
          <div className="grid grid-cols-3 gap-6">
            {/* Reference */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Reference
              </label>
              <p className="text-sm text-gray-900">Autogenerated</p>
            </div>

            {/* Payment Date */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Payment Date
              </label>
              <input
                type="date"
                value={formData.payment_date}
                onChange={(e) =>
                  setFormData({ ...formData, payment_date: e.target.value })
                }
                className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-[#623CA7]"
              />
            </div>

            {/* Amount Received */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Amount Received *
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.amount_received}
                onChange={(e) =>
                  setFormData({ ...formData, amount_received: e.target.value })
                }
                placeholder="0.00"
                className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-[#623CA7]"
                disabled={!selectedStudent}
              />
            </div>

            {/* Payment Method */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Payment Method *
              </label>
              <select
                value={formData.payment_method}
                onChange={(e) =>
                  setFormData({ ...formData, payment_method: e.target.value })
                }
                className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-[#623CA7]"
                disabled={!selectedStudent}
              >
                <option value="">Select</option>
                {paymentMethods.map((method) => (
                  <option key={method.id} value={method.id}>
                    {method.name} - {method.account_name}
                  </option>
                ))}
              </select>
            </div>

            {/* Payment Reference */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Payment Reference
                {paymentMethods.find(
                  (m) => m.id === parseInt(formData.payment_method)
                )?.requires_reference && ' *'}
              </label>
              <input
                type="text"
                value={formData.payment_reference}
                onChange={(e) =>
                  setFormData({ ...formData, payment_reference: e.target.value })
                }
                placeholder="e.g., Cheque/M-Pesa code"
                className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-[#623CA7]"
                disabled={!selectedStudent}
              />
            </div>

            {/* Narration */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Narration
              </label>
              <input
                type="text"
                value={formData.narration}
                onChange={(e) =>
                  setFormData({ ...formData, narration: e.target.value })
                }
                placeholder="Brief description"
                className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-[#623CA7]"
                disabled={!selectedStudent}
              />
            </div>
          </div>
        </div>

        {/* Invoice Assignments Section */}
        {selectedStudent && (
          <div className="p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-900">
                Allocate to Invoices
              </h3>
              <button
                onClick={handleAddAssignment}
                className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                disabled={pendingInvoices.length === 0}
              >
                <Plus className="w-4 h-4" />
                Add Allocation
              </button>
            </div>

            {loadingInvoices ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#623CA7]"></div>
              </div>
            ) : pendingInvoices.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded border border-gray-200">
                <p className="text-sm text-gray-500">
                  ✓ No pending invoices for this student
                </p>
              </div>
            ) : (
              <>
                {/* Assignments Table */}
                {assignments.length > 0 && (
                  <table className="w-full text-sm mb-4">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="pb-2 text-left font-semibold text-gray-700">
                          Invoice
                        </th>
                        <th className="pb-2 text-right font-semibold text-gray-700">
                          Balance
                        </th>
                        <th className="pb-2 text-right font-semibold text-gray-700">
                          Amount
                        </th>
                        <th className="pb-2 text-center font-semibold text-gray-700"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.map((assignment, index) => {
                        const invoice = pendingInvoices.find(
                          (inv) => inv.id === assignment.invoice_id
                        );
                        return (
                          <tr key={index} className="border-b border-gray-100">
                            <td className="py-3">
                              <select
                                value={assignment.invoice_id}
                                onChange={(e) =>
                                  handleAssignmentChange(
                                    index,
                                    'invoice_id',
                                    parseInt(e.target.value)
                                  )
                                }
                                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-[#623CA7]"
                              >
                                {pendingInvoices.map((inv) => (
                                  <option key={inv.id} value={inv.id}>
                                    {inv.reference} - {inv.academic_session_name}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3 text-right text-gray-700">
                              {invoice && formatCurrency(invoice.balance)}
                            </td>
                            <td className="py-3 text-right">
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
                                className="w-32 px-2 py-1 text-sm border border-gray-300 rounded text-right focus:outline-none focus:ring-1 focus:ring-[#623CA7]"
                              />
                            </td>
                            <td className="py-3 text-center">
                              <button
                                onClick={() => handleRemoveAssignment(index)}
                                className="px-2 py-1 text-xs text-white bg-red-600 rounded hover:bg-red-700"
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
                <div className="mt-6 flex justify-end">
                  <div className="w-80 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Amount Received:</span>
                      <span className="text-gray-900 font-medium">
                        KES {formatCurrency(formData.amount_received || 0)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Amount Allocated:</span>
                      <span className="text-gray-900 font-medium">
                        KES {formatCurrency(calculateTotalAssigned())}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-gray-300 text-base font-semibold">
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
                        KES {formatCurrency(unassignedAmount)}
                      </span>
                    </div>
                    {unassignedAmount > 0 && (
											<div className="flex items-center text-xs text-purple-600">
												<Info className="w-4 h-4 mr-1" />
												<span>Unallocated amount will be kept as credit/overpayment</span>
											</div>
										)}

										{unassignedAmount < 0 && (
											<div className="flex items-center text-xs text-red-600">
												<AlertTriangle className="w-5 h-5 mr-1" />
												<span>Allocated amount exceeds amount received</span>
											</div>
										)}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Notes */}
        <div className="px-6 pb-4">
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Notes
          </label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            rows={2}
            placeholder="Additional notes (optional)"
            className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-[#623CA7]"
            disabled={!selectedStudent}
          />
        </div>

        {/* Actions */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-2">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 text-sm border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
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
            className="flex items-center gap-2 px-4 py-2 text-sm bg-[#623CA7] text-white rounded hover:bg-[#4F2F87] disabled:opacity-50"
          >
            <span className="inline-block w-4 h-4 border-2 border-white rounded-full"></span>
            {submitting ? 'Saving...' : 'Save Receipt'}
          </button>
        </div>
      </div>
    </A4Container>
  );
}