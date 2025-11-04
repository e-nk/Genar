'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Search, X, Plus, Edit2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { financeService, Tax } from '@/lib/financeService';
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
  curriculum_name: string;
  classes: number[];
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
  income_account: number;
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

  // School info (from session/context)
  const [schoolInfo, setSchoolInfo] = useState({
    name: '',
    logo: '',
    address: '',
    phone: '',
    email: '',
  });

  // Student Selection (Top Right)
  const [showStudentSearch, setShowStudentSearch] = useState(false);
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Classroom Selection Modal
  const [showClassroomModal, setShowClassroomModal] = useState(false);
  const [classroomSearchTerm, setClassroomSearchTerm] = useState('');
  const [classrooms, setClassrooms] = useState<Class[]>([]);
  const [selectedClassroom, setSelectedClassroom] = useState<Class | null>(null);

  // Fee Structure & Session
  const [feeStructures, setFeeStructures] = useState<FeeStructure[]>([]);
  const [selectedFeeStructure, setSelectedFeeStructure] = useState<FeeStructure | null>(null);
  const [selectedSession, setSelectedSession] = useState<AcademicSession | null>(null);

  // Invoice Details
  const [formData, setFormData] = useState({
    invoice_date: new Date().toISOString().split('T')[0],
    due_date: '',
    narration: '',
    notes: '',
  });

  // Line Item Modal
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [itemForm, setItemForm] = useState<InvoiceItemForm>({
    name: '',
    description: '',
    rate: '0',
    quantity: '1',
    discount_type: 'fixed',
    discount_value: '0',
    discount_reason: '',
    order: 0,
  });

  // Invoice Items
  const [items, setItems] = useState<InvoiceItemForm[]>([]);
  const [taxes, setTaxes] = useState<Tax[]>([]);

  useEffect(() => {
    fetchSchoolInfo();
    fetchTaxes();
  }, []);

  useEffect(() => {
    if (studentSearchTerm.length >= 3) {
      searchStudents();
    }
  }, [studentSearchTerm]);

  useEffect(() => {
    if (classroomSearchTerm.length >= 2) {
      searchClassrooms();
    }
  }, [classroomSearchTerm]);

  useEffect(() => {
    if (selectedClassroom) {
      fetchFeeStructuresForClassroom();
    }
  }, [selectedClassroom]);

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

 const fetchSchoolInfo = async () => {
		try {
			// Get branch info from finance settings or branch settings
			const settings = await financeService.getFinanceSettings();
			
			setSchoolInfo({
				name: settings.branch_name || localStorage.getItem('active_branch_name') || 'School Name',
				logo: localStorage.getItem('school_logo') || '/logo.png', // Adjust path as needed
				address: localStorage.getItem('school_address') || '',
				phone: localStorage.getItem('school_phone') || '',
				email: localStorage.getItem('school_email') || '',
			});
		} catch (error) {
			// Fallback to localStorage
			setSchoolInfo({
				name: localStorage.getItem('active_branch_name') || 'School Name',
				logo: localStorage.getItem('school_logo') || '/logo.png',
				address: localStorage.getItem('school_address') || '',
				phone: localStorage.getItem('school_phone') || '',
				email: localStorage.getItem('school_email') || '',
			});
		}
	};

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
      const data = await api.get<{ students: Student[]; count: number }>(
        `/api/school/students/?search=${studentSearchTerm}&is_active=true`
      );
      setStudents(data.students || []);
    } catch (error) {
      toast.error('Failed to search students');
    }
  };

  const searchClassrooms = async () => {
    try {
      const data = await api.get<{ classes: Class[]; count: number }>(
        `/api/school/academics/classrooms/?search=${classroomSearchTerm}`
      );
      setClassrooms(data.classes || []);
    } catch (error) {
      toast.error('Failed to search classrooms');
    }
  };

  const fetchFeeStructuresForClassroom = async () => {
    if (!selectedClassroom) return;
    
    try {
      const allStructures = await financeService.getFeeStructures({ is_active: true });
      const filtered = allStructures.filter(structure => 
        structure.classes.includes(selectedClassroom.id)
      );
      setFeeStructures(filtered);
    } catch (error) {
      toast.error('Failed to load fee structures');
    }
  };

	 const handleSelectStudent = (student: Student) => {
			setSelectedStudent(student);
			setShowStudentSearch(false);
			setStudentSearchTerm('');
			
			// Auto-populate classroom
			setSelectedClassroom({
				id: student.current_class,
				name: student.classroom_name,
				code: '',
				curriculum_name: '',
			});
			
			// Fetch fee structures
      fetchFeeStructuresForClassroom();
		};

  const handleOpenItemModal = (item?: InvoiceItemForm, index?: number) => {
    if (item && index !== undefined) {
      setEditingItemIndex(index);
      setItemForm(item);
    } else {
      setEditingItemIndex(null);
      setItemForm({
        name: '',
        description: '',
        rate: '0',
        quantity: '1',
        discount_type: 'fixed',
        discount_value: '0',
        discount_reason: '',
        order: items.length,
      });
    }
    setShowItemModal(true);
  };

  const handleSaveItem = () => {
    if (!itemForm.name || !itemForm.rate) {
      toast.error('Please fill in item name and rate');
      return;
    }

    if (editingItemIndex !== null) {
      const updated = [...items];
      updated[editingItemIndex] = itemForm;
      setItems(updated);
      toast.success('Item updated');
    } else {
      setItems([...items, itemForm]);
      toast.success('Item added');
    }

    setShowItemModal(false);
    setEditingItemIndex(null);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
    toast.success('Item removed');
  };

  const calculateLineTotal = (item: InvoiceItemForm) => {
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

    return afterDiscount + taxAmount;
  };

  const calculateTotals = () => {
    const subtotal = items.reduce((sum, item) => {
      return sum + (parseFloat(item.rate) * parseFloat(item.quantity));
    }, 0);

    const discount = items.reduce((sum, item) => {
      const itemSubtotal = parseFloat(item.rate) * parseFloat(item.quantity);
      if (item.discount_type === 'percentage') {
        return sum + (itemSubtotal * (parseFloat(item.discount_value) / 100));
      }
      return sum + parseFloat(item.discount_value);
    }, 0);

    const total = items.reduce((sum, item) => sum + calculateLineTotal(item), 0);

    return { subtotal, discount, total };
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const handleSubmit = async () => {
    // Validation
    if (!selectedStudent && !selectedClassroom) {
      toast.error('Please select a student or classroom');
      return;
    }

    if (!selectedSession || !selectedFeeStructure) {
      toast.error('Please select academic session and fee structure');
      return;
    }

    if (items.length === 0) {
      toast.error('Please add at least one item');
      return;
    }

    try {
      setSubmitting(true);

      if (selectedStudent) {
        // Single student invoice
        await financeService.createInvoice({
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
        router.push('/school/finance/invoices');
      } else if (selectedClassroom) {
        // Bulk classroom invoice
        await financeService.bulkGenerateInvoices({
          classroom: selectedClassroom.id,
          academic_session: selectedSession.id,
          fee_structure: selectedFeeStructure.id,
          invoice_date: formData.invoice_date,
          due_date: formData.due_date,
        });

        toast.success('Invoices generated for classroom');
        router.push('/school/finance/invoices');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to create invoice');
    } finally {
      setSubmitting(false);
    }
  };

  const totals = calculateTotals();

  return (
    <A4Container>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {/* Header with 3 sections */}
        <div className="grid grid-cols-3 gap-4 p-6 border-b border-gray-200">
          {/* Left: Logo */}
          <div className="flex items-start">
            {schoolInfo.logo ? (
              <img src={schoolInfo.logo} alt="School Logo" className="h-20 w-20 object-contain" />
            ) : (
              <div className="h-20 w-20 bg-gray-200 rounded flex items-center justify-center">
                <span className="text-gray-500 text-xs">Logo</span>
              </div>
            )}
          </div>

          {/* Center: School Info */}
          <div className="text-center">
            <h2 className="text-lg font-bold text-gray-900 uppercase">{schoolInfo.name}</h2>
            <p className="text-sm text-gray-600 mt-1">{schoolInfo.address}</p>
            <p className="text-sm text-gray-600">{schoolInfo.phone}</p>
            <p className="text-sm text-gray-600">{schoolInfo.email}</p>
            <button className="text-xs text-blue-600 hover:underline mt-1">Update Contact</button>
          </div>

          {/* Right: Invoice To / Student Selection */}
          <div className="text-right">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">INVOICE</h1>
            
            {selectedStudent ? (
              <div className="text-left inline-block">
                <p className="text-xs text-gray-500 mb-1">Invoice To</p>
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
                        {selectedStudent.first_name[0]}{selectedStudent.last_name[0]}
                      </span>
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-sm text-blue-600 cursor-pointer hover:underline">
                      {selectedStudent.first_name} {selectedStudent.last_name}
                    </p>
                    <p className="text-xs text-gray-500">Admission # {selectedStudent.admission_number}</p>
                  </div>
                  <button
                    onClick={() => setSelectedStudent(null)}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative inline-block text-left">
                <p className="text-xs text-gray-500 mb-1">Invoice To</p>
                <button
                  onClick={() => setShowStudentSearch(!showStudentSearch)}
                  className="text-blue-600 hover:underline text-sm font-medium"
                >
                  Select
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
                          className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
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
															
															// ⭐ Auto-populate classroom
															setSelectedClassroom({
																id: student.current_class,
																name: student.classroom_name,
																code: '',
																curriculum_name: '',
															});
															
                              // Fetch fee structures for this classroom
                              fetchFeeStructuresForClassroom();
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
                                  {student.first_name[0]}{student.last_name[0]}
                                </span>
                              </div>
                            )}
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                {student.first_name} {student.last_name}
                              </p>
                              <p className="text-xs text-gray-500">{student.admission_number}</p>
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
                )}
              </div>
            )}
          </div>
        </div>

        {/* Details Section */}
        <div className="p-6 border-b border-gray-200">
          <div className="grid grid-cols-3 gap-6">
            {/* Reference */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Reference</label>
              <p className="text-sm text-gray-900">Autogenerated</p>
            </div>

            {/* Invoice Date */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Invoice Date</label>
              <input
                type="date"
                value={formData.invoice_date}
                onChange={(e) => setFormData({ ...formData, invoice_date: e.target.value })}
                className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* Due Date */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Due Date</label>
              <input
                type="date"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* Classroom */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Classroom</label>
              <button
                onClick={() => setShowClassroomModal(true)}
                className="w-full text-left px-2.5 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {selectedClassroom ? selectedClassroom.name : 'Select'}
              </button>
            </div>

            {/* Academic Session */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Academic Session</label>
              <select
                value={selectedSession?.id || ''}
                onChange={(e) => {
                  const session = selectedFeeStructure?.sessions.find(s => s.id === parseInt(e.target.value));
                  setSelectedSession(session || null);
                  
                  // Auto-populate items from session
                  if (session) {
                    const newItems = session.fee_items
                      .filter(item => !item.is_optional)
                      .map((item, index) => ({
                        fee_item: item.id,
                        name: item.name,
                        description: item.description,
                        rate: item.amount,
                        quantity: '1',
                        discount_type: 'fixed' as const,
                        discount_value: '0',
                        discount_reason: '',
                        order: index,
                      }));
                    setItems(newItems);
                  }
                }}
                className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                disabled={!selectedFeeStructure}
              >
                <option value="">Select</option>
                {selectedFeeStructure?.sessions.map((session) => (
                  <option key={session.id} value={session.id}>
                    {session.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Fee Structure */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Fee Structure</label>
              <select
                value={selectedFeeStructure?.id || ''}
                onChange={(e) => {
                  const structure = feeStructures.find(f => f.id === parseInt(e.target.value));
                  setSelectedFeeStructure(structure || null);
                  setSelectedSession(null);
                  setItems([]);
                }}
                className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                disabled={!selectedClassroom}
              >
                <option value="">Select</option>
                {feeStructures.map((structure) => (
                  <option key={structure.id} value={structure.id}>
                    {structure.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Particulars Section */}
        <div className="p-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-900">Particulars</h3>
            <button
              onClick={() => handleOpenItemModal()}
              className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
              Add Item
            </button>
          </div>

          {items.length > 0 ? (
            <>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="pb-2 text-left font-semibold text-gray-700">Particulars</th>
                    <th className="pb-2 text-right font-semibold text-gray-700">Rate</th>
                    <th className="pb-2 text-center font-semibold text-gray-700">Quantity</th>
                    <th className="pb-2 text-right font-semibold text-gray-700">Amount</th>
                    <th className="pb-2 text-center font-semibold text-gray-700"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => (
                    <tr key={index} className="border-b border-gray-100">
                      <td className="py-3">
                        <p className="font-medium text-gray-900">{item.name}</p>
                        {parseFloat(item.discount_value) > 0 && (
                          <p className="text-xs text-red-600 mt-1">
                            {item.discount_reason} Discount Amount: {item.discount_type === 'percentage' ? `${item.discount_value}%` : formatCurrency(parseFloat(item.discount_value))}
                          </p>
                        )}
                        {item.discount_reason && parseFloat(item.discount_value) > 0 && (
                          <p className="text-xs text-gray-500">Line Total: {formatCurrency(calculateLineTotal(item))}</p>
                        )}
                      </td>
                      <td className="py-3 text-right text-gray-700">
                        {formatCurrency(parseFloat(item.rate))}
                      </td>
                      <td className="py-3 text-center text-gray-700">{item.quantity}</td>
                      <td className="py-3 text-right font-medium text-gray-900">
                        {formatCurrency(calculateLineTotal(item))}
                      </td>
                      <td className="py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleOpenItemModal(item, index)}
                            className="px-2 py-1 text-xs text-blue-600 border border-blue-600 rounded hover:bg-blue-50"
                          >
                            Update
                          </button>
                          <button
                            onClick={() => handleRemoveItem(index)}
                            className="px-2 py-1 text-xs text-white bg-red-600 rounded hover:bg-red-700"
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals */}
              <div className="mt-6 flex justify-end">
                <div className="w-80 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="text-gray-900">{formatCurrency(totals.subtotal)}</span>
                  </div>
                  {totals.discount > 0 && (
                    <div className="flex justify-between text-red-600">
                      <span>Discount:</span>
                      <span>-{formatCurrency(totals.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Paid:</span>
                    <span className="text-gray-900">{formatCurrency(0)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-gray-300 text-base font-semibold">
                    <span>Amount Due:</span>
                    <span className="text-green-600">{formatCurrency(totals.total)}</span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="text-center text-gray-500 py-8">No items added yet</p>
          )}

          {/* Note */}
          <div className="mt-6">
            <p className="text-xs font-medium text-gray-700 mb-1">Note</p>
            <button className="text-xs text-blue-600 hover:underline">Add Note</button>
          </div>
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
            disabled={submitting || items.length === 0}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            <span className="inline-block w-4 h-4 border-2 border-white rounded-full"></span>
            {submitting ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {/* Classroom Selection Modal */}
      {showClassroomModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-blue-600 text-white rounded-t-lg">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <span>Academic Information</span>
              </h2>
              <button onClick={() => setShowClassroomModal(false)} className="hover:bg-white/10 rounded p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              {/* Current Classroom */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Current Classroom</label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search classroom..."
                    value={classroomSearchTerm}
                    onChange={(e) => setClassroomSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Classroom Dropdown */}
                {classroomSearchTerm.length >= 2 && (
                  <div className="mt-1 max-h-48 overflow-y-auto border border-gray-300 rounded">
                    {classrooms.length > 0 ? (
                      classrooms.map((classroom) => (
                        <button
                          key={classroom.id}
                          onClick={() => {
                            setSelectedClassroom(classroom);
                            setClassroomSearchTerm('');
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-gray-50 text-sm"
                        >
                          {classroom.name}
                        </button>
                      ))
                    ) : (
                      <p className="p-3 text-sm text-gray-500 text-center">No classrooms found</p>
                    )}
                  </div>
                )}

                {selectedClassroom && (
                  <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded flex items-center gap-2">
                    <span className="text-sm text-gray-900">{selectedClassroom.name}</span>
                    <button
                      onClick={() => {
                        setSelectedClassroom(null);
                        setFeeStructures([]);
                        setSelectedFeeStructure(null);
                        setSelectedSession(null);
                      }}
                      className="ml-auto text-gray-400 hover:text-red-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Academic Session - auto-populated after fee structure selection */}
              {selectedFeeStructure && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Academic Session</label>
                  <select
                    value={selectedSession?.id || ''}
                    onChange={(e) => {
                      const session = selectedFeeStructure?.sessions.find(s => s.id === parseInt(e.target.value));
                      setSelectedSession(session || null);
                    }}
                    className="w-full px-2.5 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">Select</option>
                    {selectedFeeStructure.sessions.map((session) => (
                      <option key={session.id} value={session.id}>
                        {session.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Fee Structure - auto-populated after classroom selection */}
              {selectedClassroom && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Fee Structure</label>
                  {feeStructures.length > 0 ? (
                    <select
                      value={selectedFeeStructure?.id || ''}
                      onChange={(e) => {
                        const structure = feeStructures.find(f => f.id === parseInt(e.target.value));
                        setSelectedFeeStructure(structure || null);
                        setSelectedSession(null);
                      }}
                      className="w-full px-2.5 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="">Select</option>
                      {feeStructures.map((structure) => (
                        <option key={structure.id} value={structure.id}>
                          {structure.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-sm text-gray-500">No fee structures available for this classroom</p>
                  )}
                </div>
              )}
            </div>

            <div className="px-4 py-3 border-t border-gray-200 flex gap-2">
              <button
                onClick={() => setShowClassroomModal(false)}
                className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => setShowClassroomModal(false)}
                disabled={!selectedFeeStructure || !selectedSession}
                className="flex-1 px-3 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Line Item Modal */}
      {showItemModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-blue-600 text-white rounded-t-lg">
              <h2 className="text-lg font-semibold">Line Item</h2>
              <button onClick={() => setShowItemModal(false)} className="hover:bg-white/10 rounded p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              {/* Select Item - if coming from fee items */}
              {selectedSession && (
                <div>
									<label className="block text-xs font-medium text-gray-700 mb-1">
										Select Item *
									</label>
									<select
										value={itemForm.fee_item || ''}
										onChange={(e) => {
											const feeItem = selectedSession?.fee_items.find(item => item.id === parseInt(e.target.value));
											if (feeItem) {
												setItemForm({
													...itemForm,
													fee_item: feeItem.id,
													name: feeItem.name,
													description: feeItem.description,
													rate: feeItem.amount,
												});
											} else {
												// Reset if custom item
												setItemForm({
													...itemForm,
													fee_item: undefined,
													name: '',
													description: '',
													rate: '0',
												});
											}
										}}
										className="w-full px-2.5 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-purple-600"
										required
									>
										<option value="">-- Select Fee Item --</option>
										{selectedSession?.fee_items.map((item) => (
											<option key={item.id} value={item.id}>
												{item.name} (KES {parseFloat(item.amount).toLocaleString()})
											</option>
										))}
									</select>
								</div>
              )}

              {/* Description */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={itemForm.description}
                  onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                  rows={2}
                  className="w-full px-2.5 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Quantity */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Quantity</label>
                  <input
                    type="number"
                    value={itemForm.quantity}
                    onChange={(e) => setItemForm({ ...itemForm, quantity: e.target.value })}
                    step="0.01"
                    className="w-full px-2.5 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Rate */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Rate</label>
                  <input
                    type="number"
                    value={itemForm.rate}
                    onChange={(e) => setItemForm({ ...itemForm, rate: e.target.value })}
                    step="0.01"
                    className="w-full px-2.5 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Discount */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Discount</label>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      value={itemForm.discount_value}
                      onChange={(e) => setItemForm({ ...itemForm, discount_value: e.target.value })}
                      step="0.01"
                      className="flex-1 px-2.5 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <select
                      value={itemForm.discount_type}
                      onChange={(e) => setItemForm({ ...itemForm, discount_type: e.target.value as 'fixed' | 'percentage' })}
                      className="px-2 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="fixed">Amount</option>
                      <option value="percentage">Percentage</option>
                    </select>
                  </div>
                </div>

                {/* Sales Tax */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Sales Tax</label>
                  <select
                    value={itemForm.tax || ''}
                    onChange={(e) => setItemForm({ ...itemForm, tax: e.target.value ? parseInt(e.target.value) : undefined })}
                    className="w-full px-2.5 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">No Tax</option>
                    {taxes.map((tax) => (
                      <option key={tax.id} value={tax.id}>
                        {tax.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Discount Description */}
              {parseFloat(itemForm.discount_value) > 0 && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Discount Description</label>
                  <input
                    type="text"
                    value={itemForm.discount_reason}
                    onChange={(e) => setItemForm({ ...itemForm, discount_reason: e.target.value })}
                    placeholder="e.g., New student voucher"
                    className="w-full px-2.5 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              )}
            </div>

            <div className="px-4 py-3 border-t border-gray-200 flex gap-2">
              <button
                onClick={() => setShowItemModal(false)}
                className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveItem}
                className="flex-1 px-3 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Save Item
              </button>
            </div>
          </div>
        </div>
      )}
    </A4Container>
  );
}