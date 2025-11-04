
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus, Trash2, Search } from 'lucide-react';
import { toast } from 'sonner';
import { financeService, Account, Tax } from '@/lib/financeService';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';

interface Student {
  id: number;
  first_name: string;
  last_name: string;
  admission_number: string;
  photo?: string;
  current_class:  number;
  classroom_name: string;
}

interface Class {
  id: number;
  name: string;
  code: string;
  curriculum_name: string;
}

interface FeeStructure {
  id: number;
  name: string;
  academic_year_name: string;
  sessions: AcademicSession[];
}

interface AcademicSession {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  fee_items: FeeItem[];
}

interface FeeItem {
  id: number;
  name: string;
  description: string;
  amount: string;
  is_optional: boolean;
  income_account?: number;
  income_account_name?: string;
}

interface InvoiceItemForm {
  fee_item?: number;
  name: string;
  description: string;
  rate: string;
  quantity: string;
  discount_type: 'fixed' | 'percentage';
  discount_value: string;
  discount_reason: string;
  tax?: number;
  order: number;
}

export default function CreateInvoicePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Student Search
  const [showStudentSearch, setShowStudentSearch] = useState(false);
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Fee Structure Data
  const [feeStructures, setFeeStructures] = useState<FeeStructure[]>([]);
  const [selectedFeeStructure, setSelectedFeeStructure] = useState<FeeStructure | null>(null);
  const [selectedSession, setSelectedSession] = useState<AcademicSession | null>(null);

  // Taxes
  const [taxes, setTaxes] = useState<Tax[]>([]);

  // Form Data
  const [formData, setFormData] = useState({
    invoice_date: new Date().toISOString().split('T')[0],
    due_date: '',
    narration: '',
    notes: '',
  });

  const [items, setItems] = useState<InvoiceItemForm[]>([]);

  useEffect(() => {
    fetchTaxes();
  }, []);

  useEffect(() => {
    if (studentSearchTerm.length >= 3) {
      searchStudents();
    }
  }, [studentSearchTerm]);

  useEffect(() => {
		if (selectedStudent) {
			fetchFeeStructures(selectedStudent.current_class); 
		}
	}, [selectedStudent]);

  useEffect(() => {
    if (selectedSession) {
      loadFeeItems();
    }
  }, [selectedSession]);

  useEffect(() => {
    // Auto-calculate due date (30 days from invoice date)
    if (formData.invoice_date) {
      const invoiceDate = new Date(formData.invoice_date);
      const dueDate = new Date(invoiceDate);
      dueDate.setDate(dueDate.getDate() + 30);
      setFormData(prev => ({
        ...prev,
        due_date: dueDate.toISOString().split('T')[0]
      }));
    }
  }, [formData.invoice_date]);

  const fetchTaxes = async () => {
    try {
      const data = await financeService.getTaxes({ is_active: true });
      setTaxes(data);
    } catch (error) {
      console.error('Failed to load taxes');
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
  const fetchFeeStructures = async (classroomId: number) => {
		try {
			setLoading(true);
			// Fetch all fee structures
			const allStructures = await financeService.getFeeStructures({ is_active: true });
			
			// ⭐ Filter structures that include this classroom ID
			const filtered = allStructures.filter(structure => 
				structure.classes.includes(classroomId) // ⭐ Changed from .some() to .includes()
			);
			
			setFeeStructures(filtered);
			
			if (filtered.length === 0) {
				toast.info('No fee structures found for this class');
			}
		} catch (error) {
			toast.error('Failed to load fee structures');
		} finally {
			setLoading(false);
		}
	};

  const loadFeeItems = () => {
    if (!selectedSession) return;

    const newItems: InvoiceItemForm[] = selectedSession.fee_items
      .filter(item => !item.is_optional)
      .map((item, index) => ({
        fee_item: item.id,
        name: item.name,
        description: item.description,
        rate: item.amount,
        quantity: '1',
        discount_type: 'fixed',
        discount_value: '0',
        discount_reason: '',
        order: index,
      }));

    setItems(newItems);
  };

  const handleAddItem = () => {
    setItems([
      ...items,
      {
        name: '',
        description: '',
        rate: '0',
        quantity: '1',
        discount_type: 'fixed',
        discount_value: '0',
        discount_reason: '',
        order: items.length,
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: keyof InvoiceItemForm, value: any) => {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  };

  const calculateSubtotal = () => {
    return items.reduce((sum, item) => {
      const rate = parseFloat(item.rate) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (rate * quantity);
    }, 0);
  };

  const calculateDiscount = () => {
    return items.reduce((sum, item) => {
      const rate = parseFloat(item.rate) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      const subtotal = rate * quantity;
      
      if (item.discount_type === 'percentage') {
        return sum + (subtotal * (parseFloat(item.discount_value) || 0) / 100);
      } else {
        return sum + (parseFloat(item.discount_value) || 0);
      }
    }, 0);
  };

  const calculateTax = () => {
    return items.reduce((sum, item) => {
      const rate = parseFloat(item.rate) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      const subtotal = rate * quantity;
      
      let afterDiscount = subtotal;
      if (item.discount_type === 'percentage') {
        afterDiscount = subtotal - (subtotal * (parseFloat(item.discount_value) || 0) / 100);
      } else {
        afterDiscount = subtotal - (parseFloat(item.discount_value) || 0);
      }

      if (item.tax) {
        const tax = taxes.find(t => t.id === item.tax);
        if (tax) {
          return sum + (afterDiscount * tax.rate / 100);
        }
      }
      
      return sum;
    }, 0);
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const discount = calculateDiscount();
    const tax = calculateTax();
    return subtotal - discount + tax;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
    }).format(amount);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedStudent) {
      toast.error('Please select a student');
      return;
    }

    if (!selectedFeeStructure || !selectedSession) {
      toast.error('Please select a fee structure and session');
      return;
    }

    if (items.length === 0) {
      toast.error('Please add at least one item');
      return;
    }

    // Validate items
    for (const item of items) {
      if (!item.name.trim() || !item.rate) {
        toast.error('Please fill in all item details');
        return;
      }
    }

    try {
      setSubmitting(true);

      const invoice = await financeService.createInvoice({
				student: selectedStudent.id,
				classroom: selectedStudent.current_class, 
				academic_session: selectedSession.id,
				fee_structure: selectedFeeStructure.id,
				invoice_date: formData.invoice_date,
				due_date: formData.due_date,
				narration: formData.narration,
				notes: formData.notes,
				items: items.map(item => ({
					fee_item: item.fee_item,
					name: item.name,
					description: item.description,
					rate: parseFloat(item.rate),
					quantity: parseFloat(item.quantity),
					discount_type: item.discount_type,
					discount_value: parseFloat(item.discount_value),
					discount_reason: item.discount_reason,
					tax: item.tax,
					order: item.order,
				})),
			});

      toast.success('Invoice created successfully');
      router.push(`/school/finance/invoices/${invoice.id}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to create invoice');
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
          <h1 className="text-lg font-semibold">Add Invoice</h1>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Student Selection */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Invoice To *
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
                    setSelectedFeeStructure(null);
                    setSelectedSession(null);
                    setItems([]);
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

          {/* Fee Structure & Session Selection */}
          {selectedStudent && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Fee Structure *
                </label>
                <select
                  value={selectedFeeStructure?.id || ''}
                  onChange={(e) => {
                    const structure = feeStructures.find(f => f.id === parseInt(e.target.value));
                    setSelectedFeeStructure(structure || null);
                    setSelectedSession(null);
                    setItems([]);
                  }}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  required
                >
                  <option value="">Select fee structure</option>
                  {feeStructures.map((structure) => (
                    <option key={structure.id} value={structure.id}>
                      {structure.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Academic Session *
                </label>
                <select
                  value={selectedSession?.id || ''}
                  onChange={(e) => {
                    const session = selectedFeeStructure?.sessions.find(s => s.id === parseInt(e.target.value));
                    setSelectedSession(session || null);
                  }}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  required
                  disabled={!selectedFeeStructure}
                >
                  <option value="">Select session</option>
                  {selectedFeeStructure?.sessions.map((session) => (
                    <option key={session.id} value={session.id}>
                      {session.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Invoice Details */}
          {selectedSession && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Invoice Date *
                  </label>
                  <input
                    type="date"
                    value={formData.invoice_date}
                    onChange={(e) => setFormData({ ...formData, invoice_date: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Due Date *
                  </label>
                  <input
                    type="date"
                    value={formData.due_date}
                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Narration
                  </label>
                  <input
                    type="text"
                    value={formData.narration}
                    onChange={(e) => setFormData({ ...formData, narration: e.target.value })}
                    placeholder="e.g., Term 1 Fees"
                    className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  />
                </div>
              </div>

              {/* Particulars/Items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-gray-900">Particulars</h3>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="flex items-center gap-1 px-2 py-1 text-xs bg-green-50 text-green-700 rounded hover:bg-green-100"
                  >
                    <Plus className="w-3 h-3" />
                    Add Item
                  </button>
                </div>

                <div className="border border-gray-200 rounded overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200">
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Particulars</th>
                        <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700">Rate</th>
                        <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700">Quantity</th>
                        <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700">Amount</th>
                        <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {items.map((item, index) => {
                        const subtotal = parseFloat(item.rate) * parseFloat(item.quantity);
                        let discountAmount = 0;
                        if (item.discount_type === 'percentage') {
                          discountAmount = subtotal * (parseFloat(item.discount_value) / 100);
                        } else {
                          discountAmount = parseFloat(item.discount_value);
                        }
                        const afterDiscount = subtotal - discountAmount;
                        
                        let taxAmount = 0;
                        if (item.tax) {
                          const tax = taxes.find(t => t.id === item.tax);
                          if (tax) {
                            taxAmount = afterDiscount * (tax.rate / 100);
                          }
                        }
                        
                        const lineTotal = afterDiscount + taxAmount;

                        return (
                          <tr key={index}>
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                value={item.name}
                                onChange={(e) => handleItemChange(index, 'name', e.target.value)}
                                placeholder="Item name"
                                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                                required
                              />
                              {item.discount_value !== '0' && (
                                <p className="text-xs text-red-600 mt-1">
                                  Discount: {item.discount_type === 'percentage' ? `${item.discount_value}%` : formatCurrency(parseFloat(item.discount_value))}
                                  {item.discount_reason && ` - ${item.discount_reason}`}
                                </p>
                              )}
                              {item.tax && (
                                <p className="text-xs text-blue-600 mt-1">
                                  Tax: {taxes.find(t => t.id === item.tax)?.name}
                                </p>
                              )}
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                value={item.rate}
                                onChange={(e) => handleItemChange(index, 'rate', e.target.value)}
                                step="0.01"
                                className="w-20 px-2 py-1 text-sm text-right border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                                required
                              />
                            </td>
                            <td className="px-3 py-2 text-center">
                              <input
                                type="number"
                                value={item.quantity}
                                onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                                step="0.01"
                                className="w-16 px-2 py-1 text-sm text-center border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                                required
                              />
                            </td>
                            <td className="px-3 py-2 text-right font-medium">
                              {formatCurrency(lineTotal)}
                            </td>
                            <td className="px-3 py-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveItem(index)}
                                className="p-1 text-red-600 hover:bg-red-50 rounded"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Summary */}
                <div className="mt-3 flex justify-end">
                  <div className="w-64 space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Subtotal:</span>
                      <span className="font-medium">{formatCurrency(calculateSubtotal())}</span>
                    </div>
                    {calculateDiscount() > 0 && (
                      <div className="flex justify-between text-red-600">
                        <span>Discount:</span>
                        <span>-{formatCurrency(calculateDiscount())}</span>
                      </div>
                    )}
                    {calculateTax() > 0 && (
                      <div className="flex justify-between text-blue-600">
                        <span>Tax:</span>
                        <span>+{formatCurrency(calculateTax())}</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-gray-200 text-base font-semibold">
                      <span>Total:</span>
                      <span className="text-green-600">{formatCurrency(calculateTotal())}</span>
                    </div>
                  </div>
                </div>
              </div>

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
                  {submitting ? 'Creating...' : 'Create Invoice'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </A4Container>
  );
}