'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  Plus,
  X,
  DollarSign,
  SquarePen,
  MessageSquareText,
  ChevronDown,
  ChevronUp,
  Menu,
  GraduationCap,
  Copy,
  FileText,
  Home,
  List,
  Calendar,
  ChevronRight,
  Search,
  Check
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { financeService, FeeStructure, Account, BranchFinanceSettings } from '@/lib/financeService';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';
import ActivityCard from '@/components/school/ActivityCard';

interface Term {
  id: number;
  name: string;
  abbreviation: string;
  term_number: number;
  start_date: string;
  end_date: string;
  is_current: boolean;
  is_active: boolean;
}

interface SessionFeeItem {
  id: number;
  name: string;
  description: string;
  amount: number;
  is_optional: boolean;
  order: number;
  income_account: number | null;
  income_account_name: string | null;
  created_at: string;
  updated_at: string;
}

interface ClassroomInfo {
  id: number;
  name: string;
  code: string;
  active_students_count: number;
  curriculum_code?: string;
  level_abbreviation?: string;
  stream_abbreviation?: string;
  invoices_issued?: number;
}

interface Student {
  id: number;
  admission_number: string;
  first_name: string;
  last_name: string;
  mode_of_study?: string;
  classroom_name?: string;
}

export default function FeeStructureSessionPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const structureId = parseInt(params.id as string);
  const termId = parseInt(searchParams.get('id') || '0');

  const [structure, setStructure] = useState<FeeStructure | null>(null);
  const [term, setTerm] = useState<Term | null>(null);
  const [allTerms, setAllTerms] = useState<Term[]>([]);
  const [sessionFeeItems, setSessionFeeItems] = useState<SessionFeeItem[]>([]);
  const [classrooms, setClassrooms] = useState<ClassroomInfo[]>([]);
  const [incomeAccounts, setIncomeAccounts] = useState<Account[]>([]);
  const [financeSettings, setFinanceSettings] = useState<BranchFinanceSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // Actions menu
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [showTermsMenu, setShowTermsMenu] = useState(true); // Expanded by default

  // Add Fee Item Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedIncomeAccount, setSelectedIncomeAccount] = useState<number | null>(null);
  const [feeAmount, setFeeAmount] = useState('');
  const [feeDescription, setFeeDescription] = useState('');
  const [feeIsOptional, setFeeIsOptional] = useState(false);
  const [feeOrder, setFeeOrder] = useState('');
  const [adding, setAdding] = useState(false);

  // Edit Fee Item Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<SessionFeeItem | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editIsOptional, setEditIsOptional] = useState(false);
  const [editOrder, setEditOrder] = useState('');
  const [updating, setUpdating] = useState(false);

  // Delete confirmation
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<SessionFeeItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Generate Invoices Modal
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [invoiceType, setInvoiceType] = useState<'classroom' | 'student'>('classroom');
  const [invoiceModeOfLearning, setInvoiceModeOfLearning] = useState<'day' | 'boarding' | 'all' | ''>('');
  const [selectedClassroom, setSelectedClassroom] = useState<number | null>(null);
  const [classroomSearch, setClassroomSearch] = useState('');
  const [showClassroomDropdown, setShowClassroomDropdown] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Student[]>([]);
  const [selectedStudents, setSelectedStudents] = useState<Student[]>([]);
  const [selectedFeeItems, setSelectedFeeItems] = useState<number[]>([]);
  const [includeOptionalItems, setIncludeOptionalItems] = useState(false);
  const [invoiceNarration, setInvoiceNarration] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [updateExistingRecords, setUpdateExistingRecords] = useState(false);
  const [showArrears, setShowArrears] = useState(false);
  const [generatingInvoices, setGeneratingInvoices] = useState(false);
  const [searchingStudents, setSearchingStudents] = useState(false);
  const [showFeeItemsDropdown, setShowFeeItemsDropdown] = useState(false);

  // SMS Modal
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [smsRecipientType, setSmsRecipientType] = useState<'classroom' | 'student'>('classroom');
  const [smsSelectedClassrooms, setSmsSelectedClassrooms] = useState<number[]>([]);
  const [smsClassroomSearch, setSmsClassroomSearch] = useState('');
  const [showSmsClassroomDropdown, setShowSmsClassroomDropdown] = useState(false);
  const [smsStudentSearch, setSmsStudentSearch] = useState('');
  const [smsSearchResults, setSmsSearchResults] = useState<Student[]>([]);
  const [smsSelectedStudents, setSmsSelectedStudents] = useState<Student[]>([]);
  const [smsMessage, setSmsMessage] = useState('');
  const [smsTemplate, setSmsTemplate] = useState<'balance_all' | 'balance_over_5k'>('balance_all');
  const [searchingSmsStudents, setSearchingSmsStudents] = useState(false);

  useEffect(() => {
    if (structureId && termId) {
      fetchData();
    }
  }, [structureId, termId]);

  const fetchData = async () => {
    try {
      setLoading(true);

      // Fetch fee structure
      const structureData = await financeService.getFeeStructure(structureId);
      setStructure(structureData);

      // Fetch term details and all terms
      if (structureData.academic_year) {
        const termsData = await api.get<{ terms: Term[] }>(
          `/api/school/academics/academic-years/${structureData.academic_year}/terms`
        );
        const terms = termsData.terms || [];
        setAllTerms(terms);
        const foundTerm = terms.find(t => t.id === termId);
        setTerm(foundTerm || null);
      }

      // Fetch classrooms
      if (structureData.classes && structureData.classes.length > 0) {
        fetchClassrooms(structureData.classes);
      }

      // Fetch session fee items
      await fetchSessionFeeItems();

      // Fetch income accounts from Chart of Accounts
      await fetchIncomeAccounts();

      // Fetch finance settings for currency
      await fetchFinanceSettings();
    } catch (error) {
      toast.error('Failed to load session data');
    } finally {
      setLoading(false);
    }
  };

  const fetchClassrooms = async (classIds: number[]) => {
    try {
      const data = await api.get<{ classes: ClassroomInfo[] }>('/api/school/academics/classrooms');
      const filteredClasses = (data.classes || []).filter(c => classIds.includes(c.id));
      setClassrooms(filteredClasses);
    } catch (error) {
      console.error('Failed to load classrooms');
    }
  };

  const fetchSessionFeeItems = async () => {
    try {
      const data = await api.get<{ fee_items: SessionFeeItem[] }>(
        `/api/school/finance/fee-structures/${structureId}/sessions/${termId}/fee-items`
      );
      setSessionFeeItems(data.fee_items || []);
    } catch (error) {
      console.error('Failed to load session fee items');
    }
  };

  const fetchIncomeAccounts = async () => {
    try {
      const data = await financeService.getAccounts({
        account_type: 'income',
        is_active: true
      });
      setIncomeAccounts(data || []);
    } catch (error) {
      console.error('Failed to load income accounts');
    }
  };

  const fetchFinanceSettings = async () => {
    try {
      const data = await financeService.getFinanceSettings();
      setFinanceSettings(data);
    } catch (error) {
      console.error('Failed to load finance settings');
    }
  };

  const handleAddFeeItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncomeAccount) {
      toast.error('Please select a fee item');
      return;
    }
    if (!feeAmount || parseFloat(feeAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    // Get the account name to use as fee item name
    const account = incomeAccounts.find(a => a.id === selectedIncomeAccount);
    if (!account) {
      toast.error('Selected account not found');
      return;
    }

    setAdding(true);
    try {
      await api.post(
        `/api/school/finance/fee-structures/${structureId}/sessions/${termId}/fee-items`,
        {
          name: account.name,
          amount: parseFloat(feeAmount),
          description: feeDescription.trim() || '',
          is_optional: feeIsOptional,
          income_account: selectedIncomeAccount,
          order: feeOrder ? parseInt(feeOrder) : undefined
        }
      );
      toast.success('Fee item added successfully');
      setShowAddModal(false);
      setSelectedIncomeAccount(null);
      setFeeAmount('');
      setFeeDescription('');
      setFeeIsOptional(false);
      setFeeOrder('');
      fetchSessionFeeItems();
    } catch (error: any) {
      toast.error(error.message || 'Failed to add fee item');
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteFeeItem = async () => {
    if (!itemToDelete) return;

    setDeleting(true);
    try {
      await api.delete(
        `/api/school/finance/fee-structures/${structureId}/sessions/${termId}/fee-items/${itemToDelete.id}/`
      );
      toast.success('Fee item removed successfully');
      setShowDeleteModal(false);
      setItemToDelete(null);
      fetchSessionFeeItems();
    } catch (error: any) {
      toast.error(error.message || 'Failed to remove fee item');
    } finally {
      setDeleting(false);
    }
  };

  const openEditModal = (item: SessionFeeItem) => {
    setItemToEdit(item);
    setEditAmount(item.amount.toString());
    setEditDescription(item.description || '');
    setEditIsOptional(item.is_optional);
    setEditOrder(item.order?.toString() || '');
    setShowEditModal(true);
  };

  const handleUpdateFeeItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemToEdit) return;

    if (!editAmount || parseFloat(editAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    setUpdating(true);
    try {
      await api.put(
        `/api/school/finance/fee-structures/${structureId}/sessions/${termId}/fee-items/${itemToEdit.id}/`,
        {
          amount: parseFloat(editAmount),
          description: editDescription.trim() || '',
          is_optional: editIsOptional,
          order: editOrder ? parseInt(editOrder) : undefined
        }
      );
      toast.success('Fee item updated successfully');
      setShowEditModal(false);
      setItemToEdit(null);
      fetchSessionFeeItems();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update fee item');
    } finally {
      setUpdating(false);
    }
  };

  const currencyCode = financeSettings?.currency_code || 'KES';

  const formatCurrency = (amount: number) => {
    const formattedAmount = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
    return `${currencyCode} ${formattedAmount}`;
  };

  // Open Invoice Modal
  const openInvoiceModal = () => {
    // Set default narration based on academic year and term
    const academicYearName = structure?.academic_year_name || '';
    const termName = term?.name || '';
    const curriculumCode = structure?.curriculum_code || '';
    const defaultNarration = `${academicYearName} ${termName}${curriculumCode ? ` (${curriculumCode})` : ''}`;
    setInvoiceNarration(defaultNarration);

    // Set default dates
    const today = new Date().toISOString().split('T')[0];
    setInvoiceDate(today);
    setDueDate('');

    // Reset other fields
    setInvoiceType('classroom');
    setInvoiceModeOfLearning('');
    setSelectedClassroom(null);
    setClassroomSearch('');
    setShowClassroomDropdown(false);
    setStudentSearch('');
    setSearchResults([]);
    setSelectedStudents([]);
    setShowFeeItemsDropdown(false);

    // Pre-select mandatory fee items
    const mandatoryItemIds = sessionFeeItems
      .filter(item => !item.is_optional)
      .map(item => item.id);
    setSelectedFeeItems(mandatoryItemIds);

    setIncludeOptionalItems(false);
    setUpdateExistingRecords(false);
    setShowArrears(true); // Default to checked

    setShowInvoiceModal(true);
  };

  // Search students
  const searchStudents = async (query: string) => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      return;
    }

    setSearchingStudents(true);
    try {
      const data = await api.get<{ students: Student[] }>(
        `/api/school/students/?search=${encodeURIComponent(query)}&page_size=10&is_active=true`
      );
      setSearchResults(data.students || []);
    } catch (error) {
      console.error('Failed to search students', error);
      setSearchResults([]);
    } finally {
      setSearchingStudents(false);
    }
  };

  // Add student to selected list
  const addStudent = (student: Student) => {
    if (!selectedStudents.find(s => s.id === student.id)) {
      setSelectedStudents([...selectedStudents, student]);
    }
    setStudentSearch('');
    setSearchResults([]);
  };

  // Remove student from selected list
  const removeStudent = (studentId: number) => {
    setSelectedStudents(selectedStudents.filter(s => s.id !== studentId));
  };

  // Toggle fee item selection
  const toggleFeeItem = (itemId: number) => {
    if (selectedFeeItems.includes(itemId)) {
      setSelectedFeeItems(selectedFeeItems.filter(id => id !== itemId));
    } else {
      setSelectedFeeItems([...selectedFeeItems, itemId]);
    }
  };

  // Get available fee items (mandatory + optional if included)
  const availableFeeItemsForInvoice = sessionFeeItems.filter(
    item => !item.is_optional || includeOptionalItems
  );

  // Handle generate invoices
  const handleGenerateInvoices = async (e: React.FormEvent) => {
    e.preventDefault();

    if (invoiceType === 'classroom' && !selectedClassroom) {
      toast.error('Please select a classroom');
      return;
    }

    if (invoiceType === 'student' && selectedStudents.length === 0) {
      toast.error('Please select at least one student');
      return;
    }

    if (selectedFeeItems.length === 0) {
      toast.error('Please select at least one fee item');
      return;
    }

    if (!invoiceDate) {
      toast.error('Please set the invoice date');
      return;
    }

    setGeneratingInvoices(true);
    try {
      // If mode_of_learning is empty or 'all', don't send it to apply to all students
      const modeOfLearning = invoiceModeOfLearning && invoiceModeOfLearning !== 'all' ? invoiceModeOfLearning : undefined;

      const response = await api.post<{
        success: boolean;
        message: string;
        created_count: number;
        updated_count: number;
        skipped_count: number;
        total_students: number;
      }>('/api/school/finance/invoices/generate/', {
        fee_structure_id: structureId,
        term_id: termId,
        invoice_type: invoiceType,
        mode_of_learning: modeOfLearning,
        classroom_id: invoiceType === 'classroom' ? selectedClassroom : undefined,
        student_ids: invoiceType === 'student' ? selectedStudents.map(s => s.id) : undefined,
        fee_item_ids: selectedFeeItems,
        narration: invoiceNarration,
        invoice_date: invoiceDate,
        due_date: dueDate || undefined,
        update_existing: updateExistingRecords,
        show_arrears: showArrears
      });

      // Show detailed success message
      const parts = [];
      if (response.created_count > 0) parts.push(`${response.created_count} created`);
      if (response.updated_count > 0) parts.push(`${response.updated_count} updated`);
      if (response.skipped_count > 0) parts.push(`${response.skipped_count} skipped`);

      toast.success(`Invoices: ${parts.join(', ')}`);
      setShowInvoiceModal(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to generate invoices');
    } finally {
      setGeneratingInvoices(false);
    }
  };

  // Calculate total amount (mandatory items only)
  const mandatoryTotal = sessionFeeItems
    .filter(item => !item.is_optional)
    .reduce((sum, item) => sum + item.amount, 0);

  // Calculate total students
  const totalStudents = classrooms.reduce((sum, c) => sum + (c.active_students_count || 0), 0);

  // SMS Modal Functions
  const smsTemplates = {
    balance_all: `Dear {FirstName}'s Parent/Guardian, your fee balance is {Currency} {Amount}. Please make payment before {DueDate}. Thank you.`,
    balance_over_5k: `Dear {FirstName}'s Parent/Guardian, your outstanding fee balance of {Currency} {Amount} requires immediate attention. Please contact the school to make arrangements. Thank you.`
  };

  const openSmsModal = () => {
    // Auto-select all classrooms in the fee structure
    const classroomIds = classrooms.map(c => c.id);
    setSmsSelectedClassrooms(classroomIds);
    setSmsRecipientType('classroom');
    setSmsClassroomSearch('');
    setShowSmsClassroomDropdown(false);
    setSmsStudentSearch('');
    setSmsSearchResults([]);
    setSmsSelectedStudents([]);
    setSmsTemplate('balance_all');
    setSmsMessage(smsTemplates.balance_all);
    setShowSmsModal(true);
  };

  const searchSmsStudents = async (query: string) => {
    if (!query || query.length < 2) {
      setSmsSearchResults([]);
      return;
    }

    setSearchingSmsStudents(true);
    try {
      const data = await api.get<{ students: Student[] }>(
        `/api/school/students/?search=${encodeURIComponent(query)}&page_size=10&is_active=true`
      );
      setSmsSearchResults(data.students || []);
    } catch (error) {
      console.error('Failed to search students', error);
      setSmsSearchResults([]);
    } finally {
      setSearchingSmsStudents(false);
    }
  };

  const addSmsStudent = (student: Student) => {
    if (!smsSelectedStudents.find(s => s.id === student.id)) {
      setSmsSelectedStudents([...smsSelectedStudents, student]);
    }
    setSmsStudentSearch('');
    setSmsSearchResults([]);
  };

  const removeSmsStudent = (studentId: number) => {
    setSmsSelectedStudents(smsSelectedStudents.filter(s => s.id !== studentId));
  };

  const toggleSmsClassroom = (classroomId: number) => {
    if (smsSelectedClassrooms.includes(classroomId)) {
      setSmsSelectedClassrooms(smsSelectedClassrooms.filter(id => id !== classroomId));
    } else {
      setSmsSelectedClassrooms([...smsSelectedClassrooms, classroomId]);
    }
  };

  const insertSmsVariable = (variable: string) => {
    setSmsMessage(prev => prev + variable);
  };

  const handleTemplateChange = (template: 'balance_all' | 'balance_over_5k') => {
    setSmsTemplate(template);
    setSmsMessage(smsTemplates[template]);
  };

  const getCharacterCount = () => {
    const count = smsMessage.length;
    const smsCount = Math.ceil(count / 160) || 1;
    return { characters: count, smsCount };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!structure || !term) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Session not found</p>
        <button
          onClick={() => router.back()}
          className="mt-4 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <>
      <A4Container>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{structure.name}</h1>
              <p className="text-sm text-gray-600">{term.name}</p>
            </div>

            <div className="flex items-center gap-2">
              {/* Invoicing Button */}
              <button
                onClick={openInvoiceModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-school-primary-navy text-white rounded text-sm hover:opacity-90 transition-opacity"
              >
                <SquarePen className="w-3.5 h-3.5" />
                Invoicing
              </button>

              {/* SMS Balance Button */}
              <button
                onClick={openSmsModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-school-primary-navy text-school-primary-navy bg-white rounded text-sm hover:bg-school-primary-navy/5 transition-colors"
              >
                <MessageSquareText className="w-3.5 h-3.5" />
                SMS Balance
              </button>

              {/* Actions Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setShowActionsMenu(!showActionsMenu)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-school-primary-navy text-school-primary-navy bg-white rounded text-sm hover:bg-school-primary-navy/5 transition-colors"
                >
                  <Menu className="w-3.5 h-3.5" />
                  Actions
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>

                {showActionsMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setShowActionsMenu(false)}
                    ></div>
                    <div className="absolute right-0 mt-2 w-60 bg-white border border-gray-200 rounded shadow-lg z-20">
                      <div className="p-1">
                        {/* View Term Fee Items - always expanded by default */}
                        <div className="relative">
                          <button
                            onClick={() => setShowTermsMenu(!showTermsMenu)}
                            className="w-full flex items-center justify-between px-3 py-2 rounded hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                          >
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4" />
                              <span>View Term Fee Items</span>
                            </div>
                            {showTermsMenu ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                          {showTermsMenu && (
                            <div className="pl-6 pb-1">
                              {allTerms.map((t) => (
                                <button
                                  key={t.id}
                                  onClick={() => {
                                    setShowActionsMenu(false);
                                    setShowTermsMenu(false);
                                    router.push(`/school/finance/fee-structures/${structureId}/session?id=${t.id}`);
                                  }}
                                  className={`w-full flex items-center gap-2 px-3 py-1.5 rounded text-left text-sm transition-colors ${
                                    t.id === termId
                                      ? 'bg-[#D0E76A]/20 text-gray-900 font-medium'
                                      : 'text-gray-600 hover:bg-gray-50'
                                  }`}
                                >
                                  <ChevronRight className="w-3 h-3" />
                                  {t.name}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <hr className="my-1 border-gray-200" />

                        <button
                          onClick={() => {
                            setShowActionsMenu(false);
                            // TODO: Implement copy from fee structure
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                        >
                          <Copy className="w-4 h-4" />
                          Copy from Fee Structure
                        </button>

                        <button
                          onClick={() => {
                            setShowActionsMenu(false);
                            // TODO: Implement optional fee item report
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                        >
                          <FileText className="w-4 h-4" />
                          Optional Fee Item Report
                        </button>

                        <hr className="my-1 border-gray-200" />

                        <button
                          onClick={() => {
                            setShowActionsMenu(false);
                            router.push(`/school/finance/fee-structures/${structureId}`);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                        >
                          <Home className="w-4 h-4" />
                          Main Fee Structure
                        </button>

                        <button
                          onClick={() => {
                            setShowActionsMenu(false);
                            router.push('/school/finance/fee-structures');
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                        >
                          <List className="w-4 h-4" />
                          View All Fee Structures
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex gap-6">
            {/* Left - Fee Items */}
            <div className="flex-1">
              <div className="bg-white rounded border border-gray-200 overflow-hidden">
                {/* Header */}
                <div className="bg-[#D0E76A] px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-gray-900">{term.name} Fee Items</h2>
                      <span className="px-2 py-0.5 bg-white/50 text-gray-700 text-xs font-medium rounded-full">
                        {sessionFeeItems.length}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 mt-0.5">
                      Mandatory Total: {formatCurrency(mandatoryTotal)}
                    </p>
                  </div>
                  <button
                    onClick={() => setShowAddModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-school-primary-navy text-white rounded text-sm hover:opacity-90 transition-opacity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Item
                  </button>
                </div>

                <div className="p-4">
                  {sessionFeeItems.length === 0 ? (
                    <div className="text-center py-8">
                      <DollarSign className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-sm text-gray-500">No fee items added yet</p>
                      <button
                        onClick={() => setShowAddModal(true)}
                        className="mt-3 text-sm text-school-primary-navy hover:underline"
                      >
                        Add your first fee item
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {sessionFeeItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center py-3 px-4 bg-gray-50 rounded"
                        >
                          {/* Left: Icon + Name */}
                          <div className="flex items-center gap-3 flex-1">
                            <div className="p-2 bg-[#D0E76A]/30 rounded">
                              <SquarePen className="w-4 h-4 text-gray-700" />
                            </div>
                            <span className="text-sm text-gray-900">{item.name}</span>
                          </div>
                          {/* Center: Amount + Mandatory/Optional */}
                          <div className="flex-1 text-center">
                            <p className="text-sm font-semibold text-gray-900">
                              {formatCurrency(item.amount)}
                            </p>
                            <p className={`text-xs ${item.is_optional ? 'text-amber-600' : 'text-green-600'}`}>
                              {item.is_optional ? 'Optional' : 'Mandatory'}
                            </p>
                          </div>
                          {/* Right: Buttons */}
                          <div className="flex items-center gap-2 flex-1 justify-end">
                            <button
                              onClick={() => openEditModal(item)}
                              className="px-2.5 py-1 text-xs font-medium text-white bg-school-primary-navy rounded hover:opacity-90 transition-opacity"
                            >
                              Update
                            </button>
                            <button
                              onClick={() => {
                                setItemToDelete(item);
                                setShowDeleteModal(true);
                              }}
                              className="px-2.5 py-1 text-xs font-medium text-school-primary-navy border border-school-primary-navy rounded hover:bg-school-primary-navy/5 transition-colors"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Sidebar - Classrooms & Activity */}
            <div className="w-80 flex-shrink-0 space-y-6">
              {/* Classrooms */}
              <div className="bg-white rounded border border-gray-200 p-4">
                <h2 className="text-base font-semibold text-gray-900 mb-3">
                  Classrooms ({classrooms.length})
                </h2>
                <hr className="border-gray-200 mb-4" />
                {classrooms.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">No classrooms assigned</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {classrooms.map((classroom) => {
                      // Extract display name: curriculum_code + level_abbreviation + stream_abbreviation
                      const displayName = classroom.curriculum_code && classroom.level_abbreviation
                        ? `${classroom.curriculum_code} ${classroom.level_abbreviation}${classroom.stream_abbreviation ? ' ' + classroom.stream_abbreviation : ''}`
                        : classroom.name;

                      // For now, use active_students_count as placeholder for invoices
                      const invoicesIssued = classroom.invoices_issued || 0;
                      const totalStudentsInClass = classroom.active_students_count || 0;

                      return (
                        <div
                          key={classroom.id}
                          className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded"
                        >
                          <Link
                            href={`/school/academics/classrooms/${classroom.id}`}
                            target="_blank"
                            className="flex items-center gap-2 group"
                          >
                            <div className="p-1.5 bg-[#D0E76A]/30 rounded">
                              <GraduationCap className="w-4 h-4 text-gray-700" />
                            </div>
                            <span className="text-sm font-medium text-school-primary-navy group-hover:underline">{displayName}</span>
                          </Link>
                          <Link
                            href="/school/finance/invoices"
                            className="text-xs text-school-primary-navy hover:underline"
                          >
                            {invoicesIssued}/{totalStudentsInClass} invoices
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <p className="text-xs text-gray-500">
                    Total Students: <span className="font-semibold text-gray-900">{totalStudents}</span>
                  </p>
                </div>
              </div>

              {/* Activity Card */}
              <ActivityCard
                createdAt={structure.created_at}
                updatedAt={structure.updated_at}
              />
            </div>
          </div>
        </div>
      </A4Container>

      {/* Add Fee Item Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowAddModal(false)}
          ></div>

          <div className="relative bg-white rounded shadow-xl w-full max-w-md">
            {/* Header */}
            <div className="px-6 py-4 bg-[#D0E76A] flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Add Fee Item</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 hover:bg-white/50 rounded transition-colors"
              >
                <X className="w-5 h-5 text-gray-700" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleAddFeeItem} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Fee Item (Income Account) *
                </label>
                <select
                  value={selectedIncomeAccount || ''}
                  onChange={(e) => setSelectedIncomeAccount(e.target.value ? parseInt(e.target.value) : null)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  required
                >
                  <option value="">Select a fee item</option>
                  {incomeAccounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.code} - {account.name}
                    </option>
                  ))}
                </select>
                {incomeAccounts.length === 0 && (
                  <p className="mt-1 text-xs text-gray-500">
                    No income accounts found. <Link href="/school/finance/accounts" className="text-school-primary-navy hover:underline">Add accounts</Link>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Amount *
                </label>
                <input
                  type="number"
                  value={feeAmount}
                  onChange={(e) => setFeeAmount(e.target.value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={feeDescription}
                  onChange={(e) => setFeeDescription(e.target.value)}
                  placeholder="Brief description of this fee item"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Order Number
                  </label>
                  <input
                    type="number"
                    value={feeOrder}
                    onChange={(e) => setFeeOrder(e.target.value)}
                    placeholder="Auto"
                    min="1"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="isOptional"
                      checked={feeIsOptional}
                      onChange={(e) => setFeeIsOptional(e.target.checked)}
                      className="w-4 h-4 text-school-primary-navy border-gray-300 rounded focus:ring-school-primary-navy"
                    />
                    <label htmlFor="isOptional" className="text-sm text-gray-700">
                      Optional
                    </label>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding || incomeAccounts.length === 0}
                  className="px-3 py-1.5 text-sm bg-school-primary-navy text-white rounded hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {adding ? 'Adding...' : 'Add Fee Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Fee Item Modal */}
      {showEditModal && itemToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowEditModal(false)}
          ></div>

          <div className="relative bg-white rounded shadow-xl w-full max-w-md">
            {/* Header */}
            <div className="px-6 py-4 bg-[#D0E76A] flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Update Fee Item</h2>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="p-1 hover:bg-white/50 rounded transition-colors"
              >
                <X className="w-5 h-5 text-gray-700" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleUpdateFeeItem} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Fee Item
                </label>
                <input
                  type="text"
                  value={itemToEdit.name}
                  disabled
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded bg-gray-50 text-gray-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Amount *
                </label>
                <input
                  type="number"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Brief description of this fee item"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Order Number
                  </label>
                  <input
                    type="number"
                    value={editOrder}
                    onChange={(e) => setEditOrder(e.target.value)}
                    placeholder="Auto"
                    min="1"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="editIsOptional"
                      checked={editIsOptional}
                      onChange={(e) => setEditIsOptional(e.target.checked)}
                      className="w-4 h-4 text-school-primary-navy border-gray-300 rounded focus:ring-school-primary-navy"
                    />
                    <label htmlFor="editIsOptional" className="text-sm text-gray-700">
                      Optional
                    </label>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-3 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="px-3 py-1.5 text-sm bg-school-primary-navy text-white rounded hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {updating ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowDeleteModal(false)}
          ></div>

          <div className="relative bg-white rounded shadow-xl w-full max-w-md">
            {/* Header */}
            <div className="px-6 py-4 bg-red-500 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Remove Fee Item</h2>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="p-1 hover:bg-white/10 rounded transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              <p className="text-sm text-gray-700 mb-6">
                Are you sure you want to remove <strong>{itemToDelete.name}</strong> from this session?
              </p>

              {/* Footer */}
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="px-3 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteFeeItem}
                  disabled={deleting}
                  className="px-3 py-1.5 text-sm bg-red-600 text-white rounded hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {deleting ? 'Removing...' : 'Remove'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Generate Invoices Modal */}
      {showInvoiceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowInvoiceModal(false)}
          ></div>

          <div className="relative bg-white rounded shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="px-6 py-4 bg-[#D0E76A] flex items-center justify-between sticky top-0">
              <div className="flex items-center gap-2">
                <SquarePen className="w-5 h-5 text-gray-700" />
                <h2 className="text-lg font-semibold text-gray-900">Generate Invoices</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowInvoiceModal(false)}
                className="p-1 hover:bg-white/50 rounded transition-colors"
              >
                <X className="w-5 h-5 text-gray-700" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleGenerateInvoices} className="p-6 space-y-4">
              {/* Type & Mode of Learning - Side by Side */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Type *
                  </label>
                  <select
                    value={invoiceType}
                    onChange={(e) => setInvoiceType(e.target.value as 'classroom' | 'student')}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  >
                    <option value="classroom">Invoice Classroom</option>
                    <option value="student">Invoice Student</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Mode of Learning
                  </label>
                  <select
                    value={invoiceModeOfLearning}
                    onChange={(e) => setInvoiceModeOfLearning(e.target.value as 'day' | 'boarding' | '')}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  >
                    <option value="">Select</option>
                    <option value="all">All</option>
                    <option value="day">Day</option>
                    <option value="boarding">Boarding</option>
                  </select>
                </div>
              </div>

              {/* Classroom or Student Selection */}
              {invoiceType === 'classroom' ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Select Classroom *
                  </label>
                  <div className="relative">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={classroomSearch}
                        onChange={(e) => setClassroomSearch(e.target.value)}
                        onFocus={() => setShowClassroomDropdown(true)}
                        placeholder="Search classroom..."
                        className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                      />
                    </div>
                    {/* Classroom Dropdown */}
                    {showClassroomDropdown && (
                      <>
                        <div
                          className="fixed inset-0 z-10"
                          onClick={() => setShowClassroomDropdown(false)}
                        ></div>
                        <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded shadow-lg max-h-48 overflow-y-auto">
                          {classrooms
                            .filter((classroom) => {
                              const displayName = classroom.curriculum_code && classroom.level_abbreviation
                                ? `${classroom.curriculum_code} ${classroom.level_abbreviation}${classroom.stream_abbreviation ? ' ' + classroom.stream_abbreviation : ''}`
                                : classroom.name;
                              return displayName.toLowerCase().includes(classroomSearch.toLowerCase());
                            })
                            .map((classroom) => {
                              const displayName = classroom.curriculum_code && classroom.level_abbreviation
                                ? `${classroom.curriculum_code} ${classroom.level_abbreviation}${classroom.stream_abbreviation ? ' ' + classroom.stream_abbreviation : ''}`
                                : classroom.name;
                              return (
                                <button
                                  key={classroom.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedClassroom(classroom.id);
                                    setClassroomSearch(displayName);
                                    setShowClassroomDropdown(false);
                                  }}
                                  className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-50 ${
                                    selectedClassroom === classroom.id ? 'bg-[#D0E76A]/20' : ''
                                  }`}
                                >
                                  <span className="font-medium">{displayName}</span>
                                  <span className="text-gray-500 ml-2">({classroom.active_students_count} students)</span>
                                </button>
                              );
                            })}
                          {classrooms.filter((classroom) => {
                            const displayName = classroom.curriculum_code && classroom.level_abbreviation
                              ? `${classroom.curriculum_code} ${classroom.level_abbreviation}${classroom.stream_abbreviation ? ' ' + classroom.stream_abbreviation : ''}`
                              : classroom.name;
                            return displayName.toLowerCase().includes(classroomSearch.toLowerCase());
                          }).length === 0 && (
                            <div className="px-3 py-2 text-sm text-gray-500">No classrooms found</div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Search Students *
                  </label>
                  <div className="relative">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={studentSearch}
                        onChange={(e) => {
                          setStudentSearch(e.target.value);
                          searchStudents(e.target.value);
                        }}
                        placeholder="Search by name or admission number..."
                        className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                      />
                    </div>
                    {/* Search Results Dropdown */}
                    {searchResults.length > 0 && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded shadow-lg max-h-40 overflow-y-auto">
                        {searchResults.map((student) => (
                          <button
                            key={student.id}
                            type="button"
                            onClick={() => addStudent(student)}
                            className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50"
                          >
                            <span className="font-medium">{student.first_name} {student.last_name}</span>
                            <span className="text-gray-500 ml-2">({student.admission_number})</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchingStudents && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded shadow-lg p-3 text-sm text-gray-500">
                        Searching...
                      </div>
                    )}
                  </div>
                  {/* Selected Students */}
                  {selectedStudents.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedStudents.map((student) => (
                        <span
                          key={student.id}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded text-sm"
                        >
                          {student.first_name} {student.last_name}
                          <button
                            type="button"
                            onClick={() => removeStudent(student.id)}
                            className="text-gray-500 hover:text-red-500"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Fee Items */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Fee Items *
                </label>
                <div className="relative">
                  <select
                    value=""
                    onChange={(e) => {
                      const itemId = parseInt(e.target.value);
                      if (itemId && !selectedFeeItems.includes(itemId)) {
                        setSelectedFeeItems([...selectedFeeItems, itemId]);
                      }
                    }}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  >
                    <option value="">Select fee item to add...</option>
                    {availableFeeItemsForInvoice
                      .filter(item => !selectedFeeItems.includes(item.id))
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} - {formatCurrency(item.amount)} {item.is_optional ? '(Optional)' : ''}
                        </option>
                      ))}
                  </select>
                </div>
                {/* Selected Fee Items as Chips */}
                {selectedFeeItems.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedFeeItems.map((itemId) => {
                      const item = availableFeeItemsForInvoice.find(i => i.id === itemId);
                      if (!item) return null;
                      return (
                        <span
                          key={item.id}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-[#D0E76A]/30 rounded text-sm"
                        >
                          {item.name} - {formatCurrency(item.amount)}
                          {item.is_optional && (
                            <span className="text-xs text-amber-600">(Opt)</span>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedFeeItems(selectedFeeItems.filter(id => id !== item.id))}
                            className="text-gray-500 hover:text-red-500 ml-1"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
                {selectedFeeItems.length === 0 && (
                  <p className="mt-2 text-xs text-gray-500">No fee items selected</p>
                )}
              </div>

              {/* Include Optional Fee Items */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="includeOptional"
                  checked={includeOptionalItems}
                  onChange={(e) => setIncludeOptionalItems(e.target.checked)}
                  className="w-4 h-4 text-school-primary-navy border-gray-300 rounded focus:ring-school-primary-navy"
                />
                <label htmlFor="includeOptional" className="text-sm text-gray-700">
                  Include Optional Fee Items
                </label>
              </div>

              {/* Narration */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Narration
                </label>
                <input
                  type="text"
                  value={invoiceNarration}
                  onChange={(e) => setInvoiceNarration(e.target.value)}
                  placeholder="Invoice narration"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                />
              </div>

              {/* Invoice Date & Due Date - Side by Side */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Invoice Date *
                  </label>
                  <input
                    type="date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  />
                </div>
              </div>

              {/* Update Existing Records & Show Arrears - Side by Side */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="updateExisting"
                    checked={updateExistingRecords}
                    onChange={(e) => setUpdateExistingRecords(e.target.checked)}
                    className="w-4 h-4 text-school-primary-navy border-gray-300 rounded focus:ring-school-primary-navy"
                  />
                  <label htmlFor="updateExisting" className="text-sm text-gray-700">
                    Update Existing Records
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="showArrears"
                    checked={showArrears}
                    onChange={(e) => setShowArrears(e.target.checked)}
                    className="w-4 h-4 text-school-primary-navy border-gray-300 rounded focus:ring-school-primary-navy"
                  />
                  <label htmlFor="showArrears" className="text-sm text-gray-700">
                    Show Arrears
                  </label>
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(false)}
                  className="px-3 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={generatingInvoices}
                  className="px-3 py-1.5 text-sm bg-school-primary-navy text-white rounded hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {generatingInvoices ? 'Generating...' : 'Generate Invoices'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Send SMS Modal */}
      {showSmsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowSmsModal(false)}
          ></div>

          <div className="relative bg-white rounded shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="px-6 py-4 bg-[#D0E76A] flex items-center justify-between sticky top-0">
              <div className="flex items-center gap-2">
                <SquarePen className="w-5 h-5 text-gray-700" />
                <h2 className="text-lg font-semibold text-gray-900">Send SMS</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSmsModal(false)}
                className="p-1 hover:bg-white/50 rounded transition-colors"
              >
                <X className="w-5 h-5 text-gray-700" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              {/* Recipients Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Recipients
                </label>
                <select
                  value={smsRecipientType}
                  onChange={(e) => setSmsRecipientType(e.target.value as 'classroom' | 'student')}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                >
                  <option value="classroom">Classrooms</option>
                  <option value="student">Individual Students</option>
                </select>
              </div>

              {/* Classroom or Student Selection */}
              {smsRecipientType === 'classroom' ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Select Classrooms
                  </label>
                  <div className="relative">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={smsClassroomSearch}
                        onChange={(e) => setSmsClassroomSearch(e.target.value)}
                        onFocus={() => setShowSmsClassroomDropdown(true)}
                        placeholder="Search classrooms..."
                        className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                      />
                    </div>
                    {/* Classroom Dropdown */}
                    {showSmsClassroomDropdown && (
                      <>
                        <div
                          className="fixed inset-0 z-10"
                          onClick={() => setShowSmsClassroomDropdown(false)}
                        ></div>
                        <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded shadow-lg max-h-48 overflow-y-auto">
                          {classrooms
                            .filter((classroom) => {
                              const displayName = classroom.curriculum_code && classroom.level_abbreviation
                                ? `${classroom.curriculum_code} ${classroom.level_abbreviation}${classroom.stream_abbreviation ? ' ' + classroom.stream_abbreviation : ''}`
                                : classroom.name;
                              return displayName.toLowerCase().includes(smsClassroomSearch.toLowerCase());
                            })
                            .map((classroom) => {
                              const displayName = classroom.curriculum_code && classroom.level_abbreviation
                                ? `${classroom.curriculum_code} ${classroom.level_abbreviation}${classroom.stream_abbreviation ? ' ' + classroom.stream_abbreviation : ''}`
                                : classroom.name;
                              const isSelected = smsSelectedClassrooms.includes(classroom.id);
                              return (
                                <button
                                  key={classroom.id}
                                  type="button"
                                  onClick={() => toggleSmsClassroom(classroom.id)}
                                  className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2 ${
                                    isSelected ? 'bg-[#D0E76A]/20' : ''
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => {}}
                                    className="w-4 h-4 text-school-primary-navy border-gray-300 rounded"
                                  />
                                  <span className="font-medium">{displayName}</span>
                                  <span className="text-gray-500">({classroom.active_students_count} students)</span>
                                </button>
                              );
                            })}
                        </div>
                      </>
                    )}
                  </div>
                  {/* Selected Classrooms */}
                  {smsSelectedClassrooms.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {smsSelectedClassrooms.map((classroomId) => {
                        const classroom = classrooms.find(c => c.id === classroomId);
                        if (!classroom) return null;
                        const displayName = classroom.curriculum_code && classroom.level_abbreviation
                          ? `${classroom.curriculum_code} ${classroom.level_abbreviation}${classroom.stream_abbreviation ? ' ' + classroom.stream_abbreviation : ''}`
                          : classroom.name;
                        return (
                          <span
                            key={classroom.id}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-[#D0E76A]/30 rounded text-sm"
                          >
                            {displayName}
                            <button
                              type="button"
                              onClick={() => toggleSmsClassroom(classroom.id)}
                              className="text-gray-500 hover:text-red-500 ml-1"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Search Students
                  </label>
                  <div className="relative">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={smsStudentSearch}
                        onChange={(e) => {
                          setSmsStudentSearch(e.target.value);
                          searchSmsStudents(e.target.value);
                        }}
                        placeholder="Search by name or admission number..."
                        className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                      />
                    </div>
                    {/* Search Results Dropdown */}
                    {smsSearchResults.length > 0 && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded shadow-lg max-h-40 overflow-y-auto">
                        {smsSearchResults.map((student) => (
                          <button
                            key={student.id}
                            type="button"
                            onClick={() => addSmsStudent(student)}
                            className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50"
                          >
                            <span className="font-medium">{student.first_name} {student.last_name}</span>
                            <span className="text-gray-500 ml-2">({student.admission_number})</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchingSmsStudents && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded shadow-lg p-3 text-sm text-gray-500">
                        Searching...
                      </div>
                    )}
                  </div>
                  {/* Selected Students */}
                  {smsSelectedStudents.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {smsSelectedStudents.map((student) => (
                        <span
                          key={student.id}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-[#D0E76A]/30 rounded text-sm"
                        >
                          {student.first_name} {student.last_name}
                          <button
                            type="button"
                            onClick={() => removeSmsStudent(student.id)}
                            className="text-gray-500 hover:text-red-500 ml-1"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Message */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Message
                </label>
                <div className="border border-gray-300 rounded overflow-hidden">
                  {/* Variable buttons */}
                  <div className="px-3 py-2 bg-gray-50 border-b border-gray-200 flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => insertSmsVariable('{FirstName}')}
                      className="px-2 py-0.5 text-xs bg-white border border-gray-300 rounded hover:bg-gray-100"
                    >
                      {'{FirstName}'}
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSmsVariable('{LastName}')}
                      className="px-2 py-0.5 text-xs bg-white border border-gray-300 rounded hover:bg-gray-100"
                    >
                      {'{LastName}'}
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSmsVariable('{Amount}')}
                      className="px-2 py-0.5 text-xs bg-white border border-gray-300 rounded hover:bg-gray-100"
                    >
                      {'{Amount}'}
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSmsVariable('{Currency}')}
                      className="px-2 py-0.5 text-xs bg-white border border-gray-300 rounded hover:bg-gray-100"
                    >
                      {'{Currency}'}
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSmsVariable('{DueDate}')}
                      className="px-2 py-0.5 text-xs bg-white border border-gray-300 rounded hover:bg-gray-100"
                    >
                      {'{DueDate}'}
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSmsVariable('{AdmissionNo}')}
                      className="px-2 py-0.5 text-xs bg-white border border-gray-300 rounded hover:bg-gray-100"
                    >
                      {'{AdmissionNo}'}
                    </button>
                  </div>
                  {/* Textarea */}
                  <textarea
                    value={smsMessage}
                    onChange={(e) => setSmsMessage(e.target.value)}
                    placeholder="Type your message here..."
                    rows={4}
                    className="w-full px-3 py-2 text-sm focus:outline-none resize-none"
                  />
                  {/* Character count */}
                  <div className="px-3 py-2 bg-gray-50 border-t border-gray-200 flex justify-between text-xs text-gray-500">
                    <span>{getCharacterCount().characters} characters</span>
                    <span>{getCharacterCount().smsCount} SMS</span>
                  </div>
                </div>
              </div>

              {/* Templates */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Templates
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleTemplateChange('balance_all')}
                    className={`px-3 py-2 text-xs rounded border transition-colors ${
                      smsTemplate === 'balance_all'
                        ? 'bg-[#D0E76A]/30 border-[#D0E76A] text-gray-900'
                        : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    Student Balance (All)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTemplateChange('balance_over_5k')}
                    className={`px-3 py-2 text-xs rounded border transition-colors ${
                      smsTemplate === 'balance_over_5k'
                        ? 'bg-[#D0E76A]/30 border-[#D0E76A] text-gray-900'
                        : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    Balance Over 5K
                  </button>
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-between pt-4">
                <button
                  type="button"
                  onClick={() => {
                    toast.info('Send Later feature coming soon');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  Send Later
                </button>
                <button
                  type="button"
                  onClick={() => {
                    toast.info('SMS sending feature coming soon');
                    setShowSmsModal(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-school-primary-navy text-white rounded hover:opacity-90 transition-opacity"
                >
                  <Check className="w-3.5 h-3.5" />
                  Send Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
