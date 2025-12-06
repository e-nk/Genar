'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  Search,
  X,
  Plus,
  SquarePen,
  School,
  FileText,
  Trash2,
  Check,
  Upload,
  Edit2
} from 'lucide-react';
import { toast } from 'sonner';
import { financeService, Tax } from '@/lib/financeService';
import { api } from '@/lib/api';

interface Student {
  id: number;
  first_name: string;
  last_name: string;
  admission_number: string;
  profile_picture?: string;
  current_class: number;
  classroom_name: string;
}

interface Classroom {
  id: number;
  name: string;
  code: string;
  branch_name: string;
  academic_year: number;
  academic_year_name: string;
  curriculum_name: string;
  curriculum_code: string;
  level_name: string;
  level_abbreviation: string;
  stream_name: string;
  stream_abbreviation: string;
  teacher_name: string | null;
  active_students_count: number;
  total_students_count: number;
  is_active: boolean;
}

interface FeeStructure {
  id: number;
  name: string;
  academic_year: number;
  academic_year_name: string;
  curriculum_name: string;
  curriculum_code: string;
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

interface Branch {
  id: number;
  name: string;
  code: string;
  type?: string;
  level?: string;
  student_number_prefix?: string;
  serialize_students_from?: number;
  tax_id?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo?: string;
  logo_url?: string | null;
}

export default function AddInvoicePage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  // Branch info
  const [branch, setBranch] = useState<Branch | null>(null);

  // Branch Edit Modal
  const [showBranchEditSheet, setShowBranchEditSheet] = useState(false);
  const [branchFormData, setBranchFormData] = useState({
    name: '',
    type: 'school',
    level: 'primary',
    student_number_prefix: '',
    serialize_students_from: undefined as number | undefined,
    tax_id: '',
    address: '',
    phone: '',
    email: '',
    website: '',
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [savingBranch, setSavingBranch] = useState(false);

  // Student Selection
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Classroom/Academic Info Selection
  const [showAcademicInfoModal, setShowAcademicInfoModal] = useState(false);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [classroomSearchTerm, setClassroomSearchTerm] = useState('');
  const [selectedClassroom, setSelectedClassroom] = useState<Classroom | null>(null);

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

  // Narration Modal
  const [showNarrationModal, setShowNarrationModal] = useState(false);
  const [tempNarration, setTempNarration] = useState('');

  // Fee Item Search
  const [feeItemSearchTerm, setFeeItemSearchTerm] = useState('');
  const [showFeeItemDropdown, setShowFeeItemDropdown] = useState(false);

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
    fetchBranchInfo();
    fetchTaxes();
    fetchClassrooms();
    fetchAllFeeStructures();
  }, []);

  const fetchAllFeeStructures = async () => {
    try {
      const allStructures = await financeService.getFeeStructures({ is_active: true });
      setFeeStructures(allStructures);
    } catch (error) {
      console.error('Failed to load fee structures');
    }
  };

  useEffect(() => {
    if (studentSearchTerm.length >= 3) {
      searchStudents();
    }
  }, [studentSearchTerm]);

  // When classroom is selected, find and set matching fee structure
  useEffect(() => {
    if (selectedClassroom && feeStructures.length > 0) {
      const matchingStructure = feeStructures.find(f => f.classes.includes(selectedClassroom.id));
      if (matchingStructure && !selectedFeeStructure) {
        setSelectedFeeStructure(matchingStructure);
      }
    }
  }, [selectedClassroom, feeStructures]);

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

  // Auto-generate narration when session and fee structure are selected
  useEffect(() => {
    if (selectedFeeStructure && selectedSession) {
      const generatedNarration = `${selectedFeeStructure.academic_year_name} ${selectedSession.name} (${selectedFeeStructure.curriculum_code || selectedFeeStructure.curriculum_name})`;
      setFormData(prev => ({ ...prev, narration: generatedNarration }));
    }
  }, [selectedFeeStructure, selectedSession]);

  const fetchBranchInfo = async () => {
    try {
      // Get branch from localStorage first (same as assessment report page)
      const branchData = localStorage.getItem('active_branch');
      if (branchData) {
        const parsedBranch = JSON.parse(branchData);
        // Fetch full branch details from API to get all fields including logo_url
        const fullBranch = await api.get<Branch>(`/api/school/branches/${parsedBranch.id}/`);
        setBranch(fullBranch);
      }
    } catch (error) {
      console.error('Failed to load branch info:', error);
      // Fallback to localStorage data if API fails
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
        // Final fallback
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

  const fetchTaxes = async () => {
    try {
      const data = await financeService.getTaxes({ is_active: true });
      setTaxes(data);
    } catch (error) {
      console.error('Failed to load taxes');
    }
  };

  const fetchClassrooms = async () => {
    try {
      const data = await api.get<{ classes: Classroom[] }>('/api/school/academics/classrooms/');
      setClassrooms(data.classes || []);
    } catch (error) {
      console.error('Failed to load classrooms');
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
    setShowStudentModal(false);
    setStudentSearchTerm('');
    setStudents([]);

    // Auto-populate classroom from classrooms list
    const classroom = classrooms.find(c => c.id === student.current_class);
    if (classroom) {
      setSelectedClassroom(classroom);
    }
  };

  const handleSelectClassroomFromModal = (classroom: Classroom, session?: AcademicSession) => {
    setSelectedClassroom(classroom);

    // Find fee structure for this classroom
    const matchingStructure = feeStructures.find(f => f.classes.includes(classroom.id));
    if (matchingStructure) {
      setSelectedFeeStructure(matchingStructure);

      // If session was selected in modal, use it
      if (session) {
        setSelectedSession(session);
        // Auto-populate items from session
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
    }

    setShowAcademicInfoModal(false);
    setClassroomSearchTerm('');
  };

  // Get fee structure abbreviation (e.g., "F4 T3" instead of full name)
  const getFeeStructureAbbr = (structure: FeeStructure | null, session: AcademicSession | null) => {
    if (!structure || !session) return '';
    // Use level abbreviation from classroom + session name abbreviation
    const levelAbbr = selectedClassroom?.level_abbreviation || '';
    const sessionAbbr = session.name.split(' ').map(w => w[0]).join('');
    return `${levelAbbr} ${sessionAbbr}`.trim() || structure.name;
  };

  // Filter classrooms based on search
  const filteredClassrooms = classrooms.filter(c => {
    if (!classroomSearchTerm) return true;
    const search = classroomSearchTerm.toLowerCase();
    return (
      c.name.toLowerCase().includes(search) ||
      c.code.toLowerCase().includes(search) ||
      c.level_name.toLowerCase().includes(search)
    );
  });

  // Filter fee items based on search
  const filteredFeeItems = selectedSession?.fee_items.filter(item => {
    if (!feeItemSearchTerm) return true;
    const search = feeItemSearchTerm.toLowerCase();
    return item.name.toLowerCase().includes(search);
  }) || [];

  // Branch Edit handlers
  const handleOpenBranchEdit = () => {
    if (branch) {
      setBranchFormData({
        name: branch.name || '',
        type: branch.type || 'school',
        level: branch.level || 'primary',
        student_number_prefix: branch.student_number_prefix || '',
        serialize_students_from: branch.serialize_students_from,
        tax_id: branch.tax_id || '',
        address: branch.address || '',
        phone: branch.phone || '',
        email: branch.email || '',
        website: branch.website || '',
      });
      if (branch.logo_url) {
        setLogoPreview(branch.logo_url);
      }
    }
    setShowBranchEditSheet(true);
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branch) return;

    setSavingBranch(true);
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('name', branchFormData.name);
      formDataToSend.append('type', branchFormData.type);
      formDataToSend.append('level', branchFormData.level);
      formDataToSend.append('is_active', 'true');
      if (branchFormData.student_number_prefix) formDataToSend.append('student_number_prefix', branchFormData.student_number_prefix);
      if (branchFormData.serialize_students_from) formDataToSend.append('serialize_students_from', branchFormData.serialize_students_from.toString());
      if (branchFormData.tax_id) formDataToSend.append('tax_id', branchFormData.tax_id);
      if (branchFormData.address) formDataToSend.append('address', branchFormData.address);
      if (branchFormData.phone) formDataToSend.append('phone', branchFormData.phone);
      if (branchFormData.email) formDataToSend.append('email', branchFormData.email);
      if (branchFormData.website) formDataToSend.append('website', branchFormData.website);

      if (logoFile) {
        formDataToSend.append('logo', logoFile);
      }

      await api.uploadPatch(`/api/school/branches/${branch.id}`, formDataToSend);
      toast.success('Branch updated successfully');
      setShowBranchEditSheet(false);
      fetchBranchInfo();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update branch');
    } finally {
      setSavingBranch(false);
    }
  };

  const handleOpenItemModal = (item?: InvoiceItemForm, index?: number) => {
    if (item && index !== undefined) {
      setEditingItemIndex(index);
      setItemForm(item);
      // Set search term to current item name for editing
      setFeeItemSearchTerm(item.name);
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
      setFeeItemSearchTerm('');
    }
    setShowFeeItemDropdown(false);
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
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const handleOpenNarrationModal = () => {
    setTempNarration(formData.narration);
    setShowNarrationModal(true);
  };

  const handleSaveNarration = () => {
    setFormData(prev => ({ ...prev, narration: tempNarration }));
    setShowNarrationModal(false);
    toast.success('Narration updated');
  };

  const handleSubmit = async () => {
    if (!selectedStudent) {
      toast.error('Please select a student');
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
    } catch (error: any) {
      toast.error(error.message || 'Failed to create invoice');
    } finally {
      setSubmitting(false);
    }
  };

  const totals = calculateTotals();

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
        <div className="flex items-center justify-between mb-3 no-print">
          <h1 className="text-xl font-bold text-gray-900">Add Invoice</h1>
          <div className="flex items-center gap-1">
            <span className="text-xs text-gray-600">Narration:</span>
            <button
              onClick={handleOpenNarrationModal}
              className="flex items-center gap-1 text-xs text-school-primary-navy hover:underline font-medium"
            >
              Update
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
                  {/* Update Contact */}
                  <button
                    onClick={handleOpenBranchEdit}
                    className="flex items-center gap-1 text-[10px] text-school-primary-navy hover:underline mt-1 no-print"
                  >
                    Update Contact
                    <SquarePen className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Right - Invoice Title and Student Selection */}
              <div className="text-right">
                <h1 className="text-base font-extrabold text-gray-900 uppercase">
                  Invoice
                </h1>

                {/* Invoice To */}
                <div className="mt-3">
                  <p className="text-[10px] text-gray-500 uppercase">Invoice To</p>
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
                          setSelectedClassroom(null);
                          setFeeStructures([]);
                          setSelectedFeeStructure(null);
                          setSelectedSession(null);
                          setItems([]);
                          setFormData(prev => ({ ...prev, narration: '' }));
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

          {/* Invoice Details Row 1: Reference, Invoice Date, Due Date */}
          <div className="px-4 py-3 border-b border-gray-200">
            <div className="grid grid-cols-3 gap-6">
              {/* Reference */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Reference</p>
                <p className="text-xs text-gray-400 mt-0.5">Auto-generated</p>
              </div>

              {/* Invoice Date */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Invoice Date</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-xs text-gray-900">
                    {formData.invoice_date ? new Date(formData.invoice_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Select'}
                  </span>
                  <button
                    onClick={() => {
                      const input = document.getElementById('invoice-date-input') as HTMLInputElement;
                      input?.showPicker();
                    }}
                    className="p-0.5 text-gray-500 hover:text-school-primary-navy no-print"
                  >
                    <SquarePen className="w-3 h-3" />
                  </button>
                  <input
                    id="invoice-date-input"
                    type="date"
                    value={formData.invoice_date}
                    onChange={(e) => setFormData({ ...formData, invoice_date: e.target.value })}
                    className="sr-only"
                  />
                </div>
              </div>

              {/* Due Date */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Due Date</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-xs text-gray-900">
                    {formData.due_date ? new Date(formData.due_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Select'}
                  </span>
                  <button
                    onClick={() => {
                      const input = document.getElementById('due-date-input') as HTMLInputElement;
                      input?.showPicker();
                    }}
                    className="p-0.5 text-gray-500 hover:text-school-primary-navy no-print"
                  >
                    <SquarePen className="w-3 h-3" />
                  </button>
                  <input
                    id="due-date-input"
                    type="date"
                    value={formData.due_date}
                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                    className="sr-only"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Invoice Details Row 2: Classroom, Academic Session, Fee Structure */}
          <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
            <div className="grid grid-cols-3 gap-6">
              {/* Classroom */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Classroom</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-xs text-gray-900">
                    {selectedClassroom ? selectedClassroom.name : 'Select'}
                  </span>
                  <button
                    onClick={() => setShowAcademicInfoModal(true)}
                    className="p-0.5 text-gray-500 hover:text-school-primary-navy no-print"
                  >
                    <SquarePen className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Academic Session */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Academic Session</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-xs text-gray-900">
                    {selectedSession ? selectedSession.name : 'Select'}
                  </span>
                  <button
                    onClick={() => setShowAcademicInfoModal(true)}
                    className="p-0.5 text-gray-500 hover:text-school-primary-navy no-print"
                  >
                    <SquarePen className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Fee Structure */}
              <div>
                <p className="text-[10px] font-medium text-gray-500 uppercase">Fee Structure</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-xs text-gray-900">
                    {selectedFeeStructure && selectedSession
                      ? `${selectedClassroom?.level_abbreviation || ''} ${selectedSession.name}`.trim()
                      : selectedFeeStructure
                        ? selectedFeeStructure.name
                        : 'Select'}
                  </span>
                  <button
                    onClick={() => setShowAcademicInfoModal(true)}
                    className="p-0.5 text-gray-500 hover:text-school-primary-navy no-print"
                  >
                    <SquarePen className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>


          {/* Particulars Section */}
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-gray-700 uppercase">Particulars</h3>
              <button
                onClick={() => handleOpenItemModal()}
                className="flex items-center gap-1 px-2 py-1 text-xs bg-school-primary-navy text-white rounded hover:opacity-90 no-print"
              >
                <Plus className="w-3 h-3" />
                Add Item
              </button>
            </div>

            {items.length > 0 ? (
              <>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-300">
                      <th className="pb-2 text-left font-semibold text-gray-700">Item</th>
                      <th className="pb-2 text-right font-semibold text-gray-700">Rate</th>
                      <th className="pb-2 text-center font-semibold text-gray-700">Qty</th>
                      <th className="pb-2 text-right font-semibold text-gray-700">Amount</th>
                      <th className="pb-2 text-center font-semibold text-gray-700 no-print w-20"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, index) => (
                      <tr key={index} className="border-b border-gray-100">
                        <td className="py-2">
                          <p className="font-medium text-gray-900">{item.name}</p>
                          {parseFloat(item.discount_value) > 0 && (
                            <p className="text-[10px] text-red-600 mt-0.5">
                              Discount: {item.discount_type === 'percentage' ? `${item.discount_value}%` : formatCurrency(parseFloat(item.discount_value))}
                              {item.discount_reason && ` (${item.discount_reason})`}
                            </p>
                          )}
                        </td>
                        <td className="py-2 text-right text-gray-700">
                          {formatCurrency(parseFloat(item.rate))}
                        </td>
                        <td className="py-2 text-center text-gray-700">{item.quantity}</td>
                        <td className="py-2 text-right font-medium text-gray-900">
                          {formatCurrency(calculateLineTotal(item))}
                        </td>
                        <td className="py-2 text-center no-print">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => handleOpenItemModal(item, index)}
                              className="p-1 text-gray-400 hover:text-school-primary-navy"
                              title="Edit"
                            >
                              <SquarePen className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => handleRemoveItem(index)}
                              className="p-1 text-gray-400 hover:text-red-600"
                              title="Remove"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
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
                      <span className="text-gray-900">{formatCurrency(totals.subtotal)}</span>
                    </div>
                    {totals.discount > 0 && (
                      <div className="flex justify-between text-red-600">
                        <span>Discount:</span>
                        <span>-{formatCurrency(totals.discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-gray-600">Paid:</span>
                      <span className="text-gray-900">{formatCurrency(0)}</span>
                    </div>
                    <div className="flex justify-between pt-1.5 border-t border-gray-300 text-sm font-bold">
                      <span>Amount Due:</span>
                      <span className="text-green-600">{formatCurrency(totals.total)}</span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-8 text-gray-400">
                <FileText className="w-8 h-8 mx-auto mb-2" />
                <p className="text-xs">No items added yet</p>
                <p className="text-[10px] mt-1">Select a session to auto-populate fee items</p>
              </div>
            )}
          </div>

          {/* Note Section */}
          <div className="px-4 pb-4">
            <label className="block text-[10px] font-medium text-gray-500 uppercase mb-1">Note</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Add a note to this invoice..."
              rows={2}
              className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy resize-none"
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
              disabled={submitting || items.length === 0 || !selectedStudent}
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs bg-school-primary-navy text-white rounded hover:opacity-90 disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              {submitting ? 'Saving...' : 'Save Invoice'}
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

      {/* Branch Edit Slide-in Sheet */}
      {showBranchEditSheet && (
        <div className="fixed inset-0 z-50 flex items-center justify-end">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !savingBranch && setShowBranchEditSheet(false)}
          ></div>

          <div className="relative bg-white shadow-2xl w-full max-w-md h-full overflow-y-auto flex flex-col">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-[#D0E76A]">
              <div className="flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-gray-800" />
                <div>
                  <h2 className="text-base font-semibold text-gray-900">
                    {branch?.name || 'Branch'}
                  </h2>
                  <p className="text-xs text-gray-700">Update contact info</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !savingBranch && setShowBranchEditSheet(false)}
                disabled={savingBranch}
                className="p-1 hover:bg-lime-200 rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Form Content */}
            <form onSubmit={handleSaveBranch} className="flex-1 overflow-y-auto p-4 space-y-3">
              {/* Logo Upload */}
              <div className="flex flex-col items-center gap-3 p-3 border-2 border-dashed border-gray-300 rounded-lg">
                {logoPreview ? (
                  <div className="relative w-24 h-24">
                    <Image
                      src={logoPreview}
                      alt="Branch logo"
                      fill
                      className="object-contain rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setLogoFile(null);
                        setLogoPreview(null);
                      }}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="w-24 h-24 bg-gray-100 rounded-lg flex items-center justify-center">
                    <Upload className="w-6 h-6 text-gray-400" />
                  </div>
                )}
                <div className="text-center">
                  <label htmlFor="logo" className="cursor-pointer hover:underline text-sm text-school-primary-navy">
                    {logoPreview ? 'Change Logo' : 'Upload Logo'}
                  </label>
                  <input
                    id="logo"
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                  <p className="text-xs text-gray-500 mt-1">PNG, JPG up to 5MB</p>
                </div>
              </div>

              {/* Branch Name */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Branch Name *</label>
                <input
                  type="text"
                  value={branchFormData.name}
                  onChange={(e) => setBranchFormData({ ...branchFormData, name: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  required
                />
              </div>

              {/* Phone & Email */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={branchFormData.phone}
                    onChange={(e) => setBranchFormData({ ...branchFormData, phone: e.target.value })}
                    placeholder="+254 700 000000"
                    className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={branchFormData.email}
                    onChange={(e) => setBranchFormData({ ...branchFormData, email: e.target.value })}
                    placeholder="branch@school.com"
                    className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  />
                </div>
              </div>

              {/* Website */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Website</label>
                <input
                  type="url"
                  value={branchFormData.website}
                  onChange={(e) => setBranchFormData({ ...branchFormData, website: e.target.value })}
                  placeholder="https://branch.school.com"
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                />
              </div>

              {/* Address */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Physical Address</label>
                <textarea
                  value={branchFormData.address}
                  onChange={(e) => setBranchFormData({ ...branchFormData, address: e.target.value })}
                  placeholder="123 Street Name, City"
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy resize-none"
                  rows={2}
                />
              </div>
            </form>

            {/* Footer */}
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowBranchEditSheet(false)}
                disabled={savingBranch}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveBranch}
                disabled={savingBranch}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 text-sm bg-school-primary-navy"
              >
                {savingBranch ? 'Updating...' : 'Update Branch'}
              </button>
            </div>
          </div>
        </div>
      )}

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
                Custom Narration
              </label>
              <textarea
                value={tempNarration}
                onChange={(e) => setTempNarration(e.target.value)}
                placeholder="e.g., 2025 Term 3 (8-4-4)"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
              />
              <p className="text-xs text-gray-500 mt-2">
                Leave empty to auto-generate from fee structure and session.
              </p>
            </div>

            {/* Footer */}
            <div className="px-5 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowNarrationModal(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveNarration}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity text-sm bg-school-primary-navy"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Line Item Modal */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowItemModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-lg">
            {/* Header */}
            <div className="px-5 py-4 bg-[#D0E76A] flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                {editingItemIndex !== null ? 'Update Item' : 'Add Item'}
              </h2>
              <button
                type="button"
                onClick={() => setShowItemModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5 space-y-4">
              {/* Select Item - Searchable dropdown */}
              <div className="relative">
                <label className="block text-xs font-medium text-gray-500 uppercase mb-1.5">
                  Item
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder={selectedSession ? "Search or type item name..." : "Type item name..."}
                    value={feeItemSearchTerm || itemForm.name}
                    onChange={(e) => {
                      setFeeItemSearchTerm(e.target.value);
                      setItemForm({ ...itemForm, name: e.target.value, fee_item: undefined });
                      setShowFeeItemDropdown(true);
                    }}
                    onFocus={() => setShowFeeItemDropdown(true)}
                    className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  />
                </div>

                {/* Dropdown with fee items */}
                {showFeeItemDropdown && selectedSession && filteredFeeItems.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {filteredFeeItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setItemForm({
                            ...itemForm,
                            fee_item: item.id,
                            name: item.name,
                            description: item.description,
                            rate: item.amount,
                          });
                          setFeeItemSearchTerm(item.name);
                          setShowFeeItemDropdown(false);
                        }}
                        className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-gray-50 text-left border-b border-gray-100 last:border-0"
                      >
                        <span className="text-sm text-gray-900">{item.name}</span>
                        <span className="text-xs text-gray-500">{formatCurrency(parseFloat(item.amount))}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-medium text-gray-500 uppercase mb-1.5">
                  Description <span className="text-gray-400 normal-case">(optional)</span>
                </label>
                <input
                  type="text"
                  value={itemForm.description}
                  onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                  placeholder="Brief description..."
                  className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                />
              </div>

              {/* Quantity & Rate Row */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase mb-1.5">
                    Quantity
                  </label>
                  <input
                    type="number"
                    value={itemForm.quantity}
                    onChange={(e) => setItemForm({ ...itemForm, quantity: e.target.value })}
                    step="1"
                    min="1"
                    className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase mb-1.5">
                    Rate
                  </label>
                  <input
                    type="number"
                    value={itemForm.rate}
                    onChange={(e) => setItemForm({ ...itemForm, rate: e.target.value })}
                    step="0.01"
                    className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  />
                </div>
              </div>

              {/* Discount Row */}
              <div>
                <label className="block text-xs font-medium text-gray-500 uppercase mb-1.5">
                  Discount
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={itemForm.discount_value}
                    onChange={(e) => setItemForm({ ...itemForm, discount_value: e.target.value })}
                    step="0.01"
                    placeholder="0"
                    className="flex-1 px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  />
                  <div className="flex bg-gray-100 rounded-lg p-0.5">
                    <button
                      type="button"
                      onClick={() => setItemForm({ ...itemForm, discount_type: 'fixed' })}
                      className={`px-3 py-2 text-xs font-medium rounded-md transition-colors ${
                        itemForm.discount_type === 'fixed'
                          ? 'bg-white text-gray-900 shadow-sm'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      KES
                    </button>
                    <button
                      type="button"
                      onClick={() => setItemForm({ ...itemForm, discount_type: 'percentage' })}
                      className={`px-3 py-2 text-xs font-medium rounded-md transition-colors ${
                        itemForm.discount_type === 'percentage'
                          ? 'bg-white text-gray-900 shadow-sm'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      %
                    </button>
                  </div>
                </div>
                {parseFloat(itemForm.discount_value) > 0 && (
                  <input
                    type="text"
                    value={itemForm.discount_reason}
                    onChange={(e) => setItemForm({ ...itemForm, discount_reason: e.target.value })}
                    placeholder="Reason for discount (optional)"
                    className="w-full mt-2 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  />
                )}
              </div>

              {/* Sales Tax */}
              <div>
                <label className="block text-xs font-medium text-gray-500 uppercase mb-1.5">
                  Sales Tax
                </label>
                <select
                  value={itemForm.tax || ''}
                  onChange={(e) => setItemForm({ ...itemForm, tax: e.target.value ? parseInt(e.target.value) : undefined })}
                  className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy bg-white"
                >
                  <option value="">No Tax</option>
                  {taxes.map((tax) => (
                    <option key={tax.id} value={tax.id}>
                      {tax.name} ({tax.rate}%)
                    </option>
                  ))}
                </select>
              </div>

              {/* Line Total Preview */}
              {itemForm.name && parseFloat(itemForm.rate) > 0 && (
                <div className="pt-3 border-t border-gray-200">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Line Total</span>
                    <span className="font-semibold text-gray-900">
                      {formatCurrency(calculateLineTotal(itemForm))}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowItemModal(false);
                  setFeeItemSearchTerm('');
                  setShowFeeItemDropdown(false);
                }}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSaveItem();
                  setFeeItemSearchTerm('');
                  setShowFeeItemDropdown(false);
                }}
                disabled={!itemForm.name || !itemForm.rate}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity text-sm bg-school-primary-navy disabled:opacity-50"
              >
                {editingItemIndex !== null ? 'Update' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Academic Information Modal */}
      {showAcademicInfoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowAcademicInfoModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Header */}
            <div className="px-5 py-4 bg-[#D0E76A] flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Current Classroom</h2>
              <button
                type="button"
                onClick={() => setShowAcademicInfoModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5 space-y-4">
              {/* Classroom Dropdown */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Classroom
                </label>
                <select
                  value={selectedClassroom?.id || ''}
                  onChange={(e) => {
                    const classroom = classrooms.find(c => c.id === parseInt(e.target.value));
                    if (classroom) {
                      setSelectedClassroom(classroom);
                      // Find matching fee structure
                      const matchingStructure = feeStructures.find(f => f.classes.includes(classroom.id));
                      if (matchingStructure) {
                        setSelectedFeeStructure(matchingStructure);
                      } else {
                        setSelectedFeeStructure(null);
                      }
                      setSelectedSession(null);
                      setItems([]);
                      setFormData(prev => ({ ...prev, narration: '' }));
                    } else {
                      setSelectedClassroom(null);
                      setSelectedFeeStructure(null);
                      setSelectedSession(null);
                      setItems([]);
                      setFormData(prev => ({ ...prev, narration: '' }));
                    }
                  }}
                  className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy bg-white"
                >
                  <option value="">-- Select Classroom --</option>
                  {classrooms.map((classroom) => (
                    <option key={classroom.id} value={classroom.id}>
                      {classroom.name} ({classroom.level_name} • {classroom.curriculum_code})
                    </option>
                  ))}
                </select>
              </div>

              {/* Academic Session Dropdown - Show when classroom is selected */}
              {selectedClassroom && (
                <>
                  {selectedFeeStructure ? (
                    <>
                      {/* Fee Structure Info */}
                      <div className="p-3 bg-gray-50 rounded-lg">
                        <p className="text-xs text-gray-500">Fee Structure</p>
                        <p className="text-sm font-medium text-gray-900">{selectedFeeStructure.name}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {selectedFeeStructure.academic_year_name} • {selectedFeeStructure.curriculum_name}
                        </p>
                      </div>

                      {/* Academic Session Dropdown */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Academic Session
                        </label>
                        <select
                          value={selectedSession?.id || ''}
                          onChange={(e) => {
                            const session = selectedFeeStructure.sessions.find(s => s.id === parseInt(e.target.value));
                            if (session) {
                              setSelectedSession(session);
                              // Auto-populate items from session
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
                            } else {
                              setSelectedSession(null);
                              setItems([]);
                            }
                          }}
                          className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy bg-white"
                        >
                          <option value="">-- Select Session --</option>
                          {selectedFeeStructure.sessions.map((session) => (
                            <option key={session.id} value={session.id}>
                              {session.name} ({session.fee_items.filter(i => !i.is_optional).length} fee items)
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  ) : (
                    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <p className="text-sm text-yellow-800">
                        No fee structure found for this classroom
                      </p>
                      <p className="text-xs text-yellow-600 mt-1">
                        Please create a fee structure that includes this classroom first.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowAcademicInfoModal(false);
                  setClassroomSearchTerm('');
                }}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAcademicInfoModal(false);
                  setClassroomSearchTerm('');
                }}
                disabled={!selectedClassroom || !selectedSession}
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
