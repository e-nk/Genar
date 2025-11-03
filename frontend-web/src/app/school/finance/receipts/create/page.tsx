'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Search, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { financeService, Invoice, PaymentMethod } from '@/lib/financeService';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';

interface Student {
  id: number;
  first_name: string;
  last_name: string;
  admission_number: string;
  photo?: string;
  classroom: number;
  classroom_name: string;
}

interface InvoiceAssignment {
  invoice_id: number;
  amount: string;
}

export default function CreateReceiptPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Student Search
  const [showStudentSearch, setShowStudentSearch] = useState(false);
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Student's pending invoices
  const [pendingInvoices, setPendingInvoices] = useState<Invoice[]>([]);
  const [loadingInvoices, setLoadingInvoices] = useState(false);

  // Payment Methods
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);

  // Form Data
  const [formData, setFormData] = useState({
    amount_received: '',
    payment_method: '',
    payment_reference: '',
    payment_date: new Date().toISOString().split('T')[0],
    narration: '',
    notes: '',
  });

  // Invoice assignments
  const [assignments, setAssignments] = useState<InvoiceAssignment[]>([]);

  useEffect(() => {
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

  const searchStudents = async () => {
		try {
			// ⭐ FIX: response has 'students' not 'results'
			const data = await api.get<{ students: Student[]; count: number }>(
				`/api/school/students/?search=${studentSearchTerm}&is_active=true`
			);
			setStudents(data.students || []); // ⭐ Changed from response.results
		} catch (error) {
			console.error('Failed to search students:', error);
			toast.error('Failed to search students');
			setStudents([]);
		}
	};

  const fetchStudentInvoices = async () => {
    if (!selectedStudent) return;

    try {
      setLoadingInvoices(true);
      const invoices = await financeService.getInvoices({
        student: selectedStudent.id,
        status: 'unpaid,uncleared', // Only pending invoices
      });

      // Filter invoices with balance
      const pending = invoices.filter(inv => parseFloat(inv.balance) > 0);
      setPendingInvoices(pending);

      // Auto-assign to invoices if only one exists
      if (pending.length === 1 && formData.amount_received) {
        const amount = parseFloat(formData.amount_received);
        const balance = parseFloat(pending[0].balance);
        setAssignments([{
          invoice_id: pending[0].id,
          amount: Math.min(amount, balance).toString(),
        }]);
      }
    } catch (error) {
      toast.error('Failed to load student invoices');
    } finally {
      setLoadingInvoices(false);
    }
  };

  const handleAddAssignment = () => {
    setAssignments([
      ...assignments,
      { invoice_id: 0, amount: '0' },
    ]);
  };

  const handleRemoveAssignment = (index: number) => {
    setAssignments(assignments.filter((_, i) => i !== index));
  };

  const handleAssignmentChange = (index: number, field: keyof InvoiceAssignment, value: any) => {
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
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(typeof amount === 'string' ? parseFloat(amount) : amount);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedStudent) {
      toast.error('Please select a student');
      return;
    }

    if (!formData.payment_method) {
      toast.error('Please select a payment method');
      return;
    }

    if (!formData.amount_received || parseFloat(formData.amount_received) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    // Validate assignments
    const totalAssigned = calculateTotalAssigned();
    const amountReceived = parseFloat(formData.amount_received);

    if (totalAssigned > amountReceived) {
      toast.error('Total assigned amount cannot exceed amount received');
      return;
    }

    // Validate each assignment
    for (const assignment of assignments) {
      if (!assignment.invoice_id || assignment.invoice_id === 0) {
        toast.error('Please select an invoice for all assignments');
        return;
      }

      const invoice = pendingInvoices.find(inv => inv.id === assignment.invoice_id);
      if (invoice && parseFloat(assignment.amount) > parseFloat(invoice.balance)) {
        toast.error(`Amount for ${invoice.reference} cannot exceed balance`);
        return;
      }
    }

    try {
      setSubmitting(true);

      const receipt = await financeService.createReceipt({
        student: selectedStudent.id,
        amount_received: parseFloat(formData.amount_received),
        payment_method: parseInt(formData.payment_method),
        payment_reference: formData.payment_reference,
        narration: formData.narration,
        notes: formData.notes,
        invoice_assignments: assignments.filter(a => a.invoice_id > 0).map(a => ({
          invoice_id: a.invoice_id,
          amount: parseFloat(a.amount),
        })),
      });

      toast.success('Receipt created successfully');
      router.push(`/school/finance/receipts/${receipt.id}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to create receipt');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <A4Container>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 bg-school-primary-blue text-white rounded-t-lg">
          <button
            onClick={() => router.back()}
            className="p-1 hover:bg-white/10 rounded"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold">Add Receipt</h1>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Student Selection */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Receipt From *
            </label>
            
            {selectedStudent ? (
              <div className="flex items-center justify-between p-3 border border-gray-300 rounded">
                <div className="flex items-center gap-3">
                  {selectedStudent.photo ? (
                    <img 
                      src={selectedStudent.photo} 
                      alt={`${selectedStudent.first_name} ${selectedStudent.last_name}`}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                      <span className="text-gray-600 font-medium">
                        {selectedStudent.first_name[0]}{selectedStudent.last_name[0]}
                      </span>
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-gray-900">
                      {selectedStudent.first_name} {selectedStudent.last_name}
                    </p>
                    <p className="text-sm text-gray-500">
                      Admission # {selectedStudent.admission_number}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStudent(null);
                    setPendingInvoices([]);
                    setAssignments([]);
                  }}
                  className="text-sm text-red-600 hover:underline"
                >
                  Change
                </button>
              </div>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowStudentSearch(!showStudentSearch)}
                  className="w-full px-3 py-2 text-left text-sm border border-gray-300 rounded hover:bg-gray-50"
                >
                  Select Student
                </button>

                {showStudentSearch && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg">
                    <div className="p-3 border-b border-gray-200">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                          type="text"
                          placeholder="Search by name or admission number..."
                          value={studentSearchTerm}
                          onChange={(e) => setStudentSearchTerm(e.target.value)}
                          className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                          autoFocus
                        />
                      </div>
                    </div>

                    <div className="max-h-64 overflow-y-auto">
                      {students.length > 0 ? (
                        students.map((student) => (
                          <button
                            key={student.id}
                            type="button"
                            onClick={() => {
                              setSelectedStudent(student);
                              setShowStudentSearch(false);
                              setStudentSearchTerm('');
                            }}
                            className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 text-left"
                          >
                            {student.photo ? (
                              <img 
                                src={student.photo} 
                                alt={`${student.first_name} ${student.last_name}`}
                                className="w-8 h-8 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                                <span className="text-xs text-gray-600 font-medium">
                                  {student.first_name[0]}{student.last_name[0]}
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

          {/* Payment Details */}
          {selectedStudent && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Amount Received *
                  </label>
                  <input
                    type="number"
                    value={formData.amount_received}
                    onChange={(e) => setFormData({ ...formData, amount_received: e.target.value })}
                    step="0.01"
                    placeholder="0.00"
                    className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Payment Date *
                  </label>
                  <input
                    type="date"
                    value={formData.payment_date}
                    onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Narration
                </label>
                <input
                  type="text"
                  value={formData.narration}
                  onChange={(e) => setFormData({ ...formData, narration: e.target.value })}
                  placeholder="Brief description of payment"
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                />
              </div>

              {/* Invoice Assignments */}
              {loadingInvoices ? (
                <div className="text-center py-4">
                  <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-school-primary-blue"></div>
                  <p className="text-sm text-gray-500 mt-2">Loading pending invoices...</p>
                </div>
              ) : pendingInvoices.length > 0 ? (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold text-gray-900">
                      Assign to Invoices
                    </h3>
                    <button
                      type="button"
                      onClick={handleAddAssignment}
                      className="flex items-center gap-1 px-2 py-1 text-xs bg-green-50 text-green-700 rounded hover:bg-green-100"
                    >
                      <Plus className="w-3 h-3" />
                      Add Assignment
                    </button>
                  </div>

                  <div className="space-y-2">
                    {assignments.map((assignment, index) => {
                      const selectedInvoice = pendingInvoices.find(inv => inv.id === assignment.invoice_id);
                      return (
                        <div key={index} className="flex items-center gap-2">
                          <select
                            value={assignment.invoice_id}
                            onChange={(e) => handleAssignmentChange(index, 'invoice_id', parseInt(e.target.value))}
                            className="flex-1 px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                          >
                            <option value="0">Select invoice</option>
                            {pendingInvoices.map((invoice) => (
                              <option key={invoice.id} value={invoice.id}>
                                {invoice.reference} - Balance: {formatCurrency(invoice.balance)}
                              </option>
                            ))}
                          </select>

                          <input
                            type="number"
                            value={assignment.amount}
                            onChange={(e) => handleAssignmentChange(index, 'amount', e.target.value)}
                            step="0.01"
                            max={selectedInvoice ? selectedInvoice.balance : undefined}
                            placeholder="Amount"
                            className="w-32 px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                          />

                          <button
                            type="button"
                            onClick={() => handleRemoveAssignment(index)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Assignment Summary */}
                  <div className="mt-3 p-3 bg-gray-50 rounded border border-gray-200">
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Amount Received:</span>
                        <span className="font-medium">{formatCurrency(formData.amount_received || '0')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Assigned:</span>
                        <span className="font-medium text-green-600">{formatCurrency(calculateTotalAssigned())}</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-gray-200">
                        <span className="font-medium text-gray-900">Unassigned/Overpayment:</span>
                        <span className={`font-semibold ${calculateUnassigned() > 0 ? 'text-purple-600' : 'text-gray-900'}`}>
                          {formatCurrency(calculateUnassigned())}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-blue-50 rounded border border-blue-200">
                  <p className="text-sm text-blue-700">
                    ✓ No pending invoices for this student
                  </p>
                </div>
              )}

              {/* Notes */}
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

              {/* Submit Buttons */}
              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-3 py-2 text-sm bg-school-primary-blue text-white rounded hover:bg-school-primary-violet transition-colors disabled:opacity-50"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Create Receipt'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </A4Container>
  );
}