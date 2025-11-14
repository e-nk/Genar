'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  Plus,
  Filter,
  FileText,
  Hash,
  CheckCircle,
  X,
  Download,
  Loader2,
  ChevronDown,
  Zap,
  GitBranch,
  UserPlus,
  Edit3,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import SearchableSelect from '@/components/SearchableSelect';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// ===== INTERFACES =====
interface Student {
  id: number;
  first_name: string;
  last_name: string;
  middle_name?: string;
  admission_number: string;
  email?: string;
  phone?: string;
  date_of_birth?: string;
  gender: string;
  enrollment_date?: string;
  status: string;
  classroom_name?: string;
  current_class?: number | null;
  mode_of_learning: string;
  account_balance: number;
  country?: string;
  religion?: string;
  unique_personal_id?: string;
}

interface Classroom {
  id: number;
  name: string;
  code: string;
}

interface Branch {
  id: number;
  name: string;
}

interface AcademicYear {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
}

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'alumni', label: 'Alumni' },
  { value: 'deceased', label: 'Deceased' },
  { value: 'graduated', label: 'Graduated' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'transferred', label: 'Transferred' },
];

// ===== MAIN COMPONENT =====
export default function StudentsPage() {
  const router = useRouter();

  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  // Selection state
  const [selectedStudents, setSelectedStudents] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showCrossBranchModal, setShowCrossBranchModal] = useState(false);
  const [showAllocateModal, setShowAllocateModal] = useState(false);
  const [showBatchUpdateModal, setShowBatchUpdateModal] = useState(false);

  // Data for dropdowns
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);

  // Add Student Form
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    middle_name: '',
    admission_number: '',
    email: '',
    phone: '',
    date_of_birth: '',
    gender: 'male',
    mode_of_learning: 'day',
    current_class: null as number | null,
  });

  // Filter State
  const [filters, setFilters] = useState({
    order_by: 'admission_number',
    order: 'asc',
    status: '',
    gender: '',
    classroom: null as number | null,
    mode_of_learning: '',
    academic_year: null as number | null,
    without_parent: false,
    search: '',
  });

  // Export State
  const [exportStatus, setExportStatus] = useState('');
  const [exporting, setExporting] = useState(false);

  // Batch action states
  const [targetBranch, setTargetBranch] = useState<number | null>(null);
  const [allocateClassroom, setAllocateClassroom] = useState<number | null>(null);
  const [setAsCurrentClassroom, setSetAsCurrentClassroom] = useState(true);
  const [batchUpdateField, setBatchUpdateField] = useState('status');
  const [batchUpdateValue, setBatchUpdateValue] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchStudents();
    fetchClassrooms();
    fetchBranches();
    fetchAcademicYears();
  }, []);

  // Debounced search effect
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setPage(1);
      fetchStudents(true);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [filters.search]);

  // Fetch when filters change (except search which is debounced above)
  useEffect(() => {
    setPage(1);
    fetchStudents(true);
  }, [filters.status, filters.gender, filters.classroom, filters.mode_of_learning, filters.order_by, filters.order]);

  useEffect(() => {
    setSelectAll(selectedStudents.length === students.length && students.length > 0);
  }, [selectedStudents, students]);

  // Infinite scroll handler
  useEffect(() => {
    const handleScroll = () => {
      if (loading || loadingMore || !hasMore) return;

      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const scrollHeight = document.documentElement.scrollHeight;
      const clientHeight = document.documentElement.clientHeight;

      // Load more when user is 300px from bottom
      if (scrollTop + clientHeight >= scrollHeight - 300) {
        loadMoreStudents();
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [loading, loadingMore, hasMore, page]);

  const fetchStudents = async (reset = false) => {
    try {
      const currentPage = reset ? 1 : page;
      const isInitialLoad = reset || currentPage === 1;

      if (isInitialLoad) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      const params = new URLSearchParams();

      if (filters.search) params.append('search', filters.search);
      if (filters.status) params.append('status', filters.status);
      if (filters.gender) params.append('gender', filters.gender);
      if (filters.classroom) params.append('classroom', filters.classroom.toString());
      if (filters.mode_of_learning) params.append('mode_of_learning', filters.mode_of_learning);
      params.append('order_by', filters.order === 'desc' ? `-${filters.order_by}` : filters.order_by);

      // Add pagination parameters
      params.append('page', currentPage.toString());
      params.append('page_size', '50');

      const data = await api.get<{ students: Student[]; count: number; next: string | null }>(`/api/school/students?${params.toString()}`);

      const studentsList = data.students || [];

      if (reset || currentPage === 1) {
        setStudents(studentsList);
        setSelectedStudents([]);
      } else {
        setStudents(prev => [...prev, ...studentsList]);
      }

      setTotalCount(data.count || studentsList.length);
      setHasMore(!!data.next);

      if (reset) {
        setPage(1);
      }
    } catch (error) {
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const loadMoreStudents = () => {
    if (!loadingMore && hasMore) {
      setPage(prev => prev + 1);
      fetchStudents(false);
    }
  };

  const fetchClassrooms = async () => {
    try {
      const data = await api.get<{ classes: Classroom[] }>('/api/school/academics/classrooms');
      setClassrooms(data.classes || []);
    } catch (error) {
      console.error('Failed to load classrooms');
    }
  };

  const fetchBranches = async () => {
    try {
      const data = await api.get<{ branches: Branch[] }>('/api/school/branches');
      setBranches(data.branches || []);
    } catch (error) {
      console.error('Failed to load branches');
    }
  };

  const fetchAcademicYears = async () => {
    try {
      const data = await api.get<{ academic_years: AcademicYear[] }>('/api/school/academics/academic-years');
      setAcademicYears(data.academic_years || []);
    } catch (error) {
      console.error('Failed to load academic years');
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await api.post('/api/school/students', formData);
      toast.success('Student added successfully');
      setShowAddModal(false);
      setFormData({
        first_name: '',
        last_name: '',
        middle_name: '',
        admission_number: '',
        email: '',
        phone: '',
        date_of_birth: '',
        gender: 'male',
        mode_of_learning: 'day',
        current_class: null,
      });
      fetchStudents();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to add student');
    }
  };

  const handleExport = async () => {
    try {
      setExporting(true);

      const params = new URLSearchParams();
      if (exportStatus) params.append('status', exportStatus);

      const data = await api.get<{ students: Student[] }>(`/api/school/students?${params.toString()}`);

      if (!data.students || data.students.length === 0) {
        toast.error('No records to export');
        setExporting(false);
        return;
      }

      // Create CSV content
      const headers = ['Adm.No.', 'Name', 'Gender', 'Country', 'Religion', 'Date of Birth', 'UPI', 'Mode of Learning', 'Classroom', 'Status'];
      const rows = data.students.map(s => [
        s.admission_number,
        `${s.first_name} ${s.middle_name || ''} ${s.last_name}`.trim(),
        s.gender,
        s.country || '',
        s.religion || '',
        s.date_of_birth || '',
        s.unique_personal_id || '',
        s.mode_of_learning,
        s.classroom_name || 'Not assigned',
        s.status,
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n');

      // Download CSV
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students_${exportStatus || 'all'}_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.success(`Exported ${data.students.length} student(s)`);
      setShowExportModal(false);
      setExportStatus('');
    } catch (error) {
      toast.error('Failed to export students');
    } finally {
      setExporting(false);
    }
  };

  const handleCrossBranchAssign = async () => {
    if (!targetBranch) {
      toast.error('Please select a target branch');
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post(`/api/school/students/cross-branch-assign/`, {
        student_ids: selectedStudents,
        target_branch: targetBranch,
      });

      toast.success(response.message || 'Students assigned to new branch successfully');
      setShowCrossBranchModal(false);
      setTargetBranch(null);
      setSelectedStudents([]);
      fetchStudents();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to assign students to new branch');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAllocateClassroom = async () => {
    if (!allocateClassroom) {
      toast.error('Please select a classroom');
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post(`/api/school/students/allocate-classroom/`, {
        student_ids: selectedStudents,
        classroom: allocateClassroom,
        set_as_current: setAsCurrentClassroom,
      });

      toast.success(response.message || 'Students allocated to classroom successfully');
      setShowAllocateModal(false);
      setAllocateClassroom(null);
      setSetAsCurrentClassroom(true);
      setSelectedStudents([]);
      fetchStudents();
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || 'Failed to allocate students to classroom';
      // Show warning toast for "already assigned" cases instead of error
      if (errorMsg.includes('already assigned')) {
        toast.warning(errorMsg);
      } else {
        toast.error(errorMsg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleBatchUpdate = async () => {
    if (!batchUpdateValue) {
      toast.error(`Please select a ${batchUpdateField}`);
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post(`/api/school/students/batch-update/`, {
        student_ids: selectedStudents,
        field: batchUpdateField,
        value: batchUpdateValue,
      });

      toast.success(response.message || 'Students updated successfully');
      setShowBatchUpdateModal(false);
      setBatchUpdateField('status');
      setBatchUpdateValue('');
      setSelectedStudents([]);
      fetchStudents();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update students');
    } finally {
      setSubmitting(false);
    }
  };

  const applyFilter = () => {
    setShowFilterModal(false);
    fetchStudents();
  };

  const clearFilters = () => {
    setFilters({
      order_by: 'admission_number',
      order: 'asc',
      status: '',
      gender: '',
      classroom: null,
      mode_of_learning: '',
      academic_year: null,
      without_parent: false,
      search: '',
    });
    setShowFilterModal(false);
  };

  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedStudents([]);
    } else {
      setSelectedStudents(students.map(s => s.id));
    }
  };

  const toggleStudentSelection = (studentId: number) => {
    if (selectedStudents.includes(studentId)) {
      setSelectedStudents(selectedStudents.filter(id => id !== studentId));
    } else {
      setSelectedStudents([...selectedStudents, studentId]);
    }
  };

  const activeFiltersCount = [
    filters.status,
    filters.gender,
    filters.classroom,
    filters.mode_of_learning,
    filters.academic_year,
    filters.without_parent,
  ].filter(Boolean).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading students...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      {/* Compact One-Line Header with Stats */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="p-4" style={{ backgroundColor: '#D0E76A' }}>
          <div className="flex items-center justify-between gap-4">
            {/* Left: Title + Stats */}
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-white/40">
                  <Users className="w-5 h-5 text-gray-800" />
                </div>
                <h1 className="text-lg font-bold text-gray-900">Students</h1>
              </div>

              {/* Inline Stats */}
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-gray-700 font-medium">Total:</span>
                  <span className="font-bold text-gray-900">{totalCount || students.length}</span>
                </div>
                <div className="h-4 w-px bg-gray-400" />
                <div className="flex items-center gap-2">
                  <span className="text-gray-700 font-medium">Loaded:</span>
                  <span className="font-bold text-blue-700">{students.length}</span>
                </div>
                <div className="h-4 w-px bg-gray-400" />
                <div className="flex items-center gap-2">
                  <span className="text-gray-700 font-medium">Active:</span>
                  <span className="font-bold text-green-700">
                    {students.filter((s) => s.status === 'active').length}
                  </span>
                </div>
                <div className="h-4 w-px bg-gray-400" />
                <div className="flex items-center gap-2">
                  <span className="text-gray-700 font-medium">Inactive:</span>
                  <span className="font-bold text-gray-700">
                    {students.filter((s) => s.status === 'inactive').length}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Action Buttons */}
            <div className="flex items-center gap-2">
              {/* Batch Actions - show when students are selected */}
              {selectedStudents.length > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-colors text-sm">
                      <Zap className="w-4 h-4" />
                      Batch Action ({selectedStudents.length})
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-64">
                    <DropdownMenuItem
                      onClick={() => setShowCrossBranchModal(true)}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <GitBranch className="w-4 h-4" />
                      <span>Assign Across Branch</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setShowAllocateModal(true)}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Allocate Classroom</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setShowBatchUpdateModal(true)}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                      <span>Batch Update</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              <Button
                onClick={() => setShowAddModal(true)}
                className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
                size="sm"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Student
              </Button>

              <Button
                variant="outline"
                onClick={() => setShowFilterModal(true)}
                size="sm"
                className={`hover:bg-blue-50 ${activeFiltersCount > 0 ? 'border-school-primary-navy' : ''}`}
              >
                <Filter className="w-4 h-4 mr-2" />
                Filter
                {activeFiltersCount > 0 && (
                  <span className="ml-2 bg-school-primary-navy text-white text-xs px-1.5 py-0.5 rounded-full">
                    {activeFiltersCount}
                  </span>
                )}
              </Button>

              {/* Actions Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="hover:bg-blue-50"
                  >
                    Actions
                    <ChevronDown className="w-4 h-4 ml-2" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem
                    onClick={() => setShowExportModal(true)}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Students</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="p-4 bg-white border-t border-gray-200">
          <Input
            type="text"
            placeholder="Search by name, admission number, email, phone..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="max-w-md"
          />
        </div>
      </div>

      {/* Students List */}
      {students.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Students Found</h3>
          <p className="text-gray-600 mb-6">
            {activeFiltersCount > 0
              ? 'Try adjusting your filters'
              : 'Get started by adding your first student'}
          </p>
          {activeFiltersCount === 0 && (
            <Button
              onClick={() => setShowAddModal(true)}
              className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add First Student
            </Button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead style={{ backgroundColor: '#D0E76A' }}>
              <tr>
                <th className="px-4 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectAll}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 rounded border-gray-300 text-school-primary-navy focus:ring-school-primary-navy"
                  />
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">
                  Name
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">
                  Admission No.
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">
                  Gender
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">
                  Classroom
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">
                  Mode
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">
                  Balance
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">
                  Status
                </th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-900">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {students.map((student) => (
                <tr
                  key={student.id}
                  className={`hover:bg-blue-50 transition-colors ${selectedStudents.includes(student.id) ? 'bg-blue-100' : ''}`}
                >
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selectedStudents.includes(student.id)}
                      onChange={() => toggleStudentSelection(student.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-4 h-4 rounded border-gray-300 text-school-primary-navy focus:ring-school-primary-navy"
                    />
                  </td>

                  {/* Name */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-school-primary-navy text-white flex items-center justify-center text-sm font-semibold flex-shrink-0">
                        {student.first_name[0]}
                        {student.last_name[0]}
                      </div>
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {student.first_name} {student.middle_name} {student.last_name}
                      </p>
                    </div>
                  </td>

                  {/* Admission No */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Hash className="w-3.5 h-3.5 text-gray-400" />
                      <span className="text-sm font-semibold text-gray-900">
                        {student.admission_number}
                      </span>
                    </div>
                  </td>

                  {/* Gender */}
                  <td className="px-4 py-3">
                    <span className="text-sm text-gray-900 font-medium capitalize">
                      {student.gender}
                    </span>
                  </td>

                  {/* Classroom */}
                  <td className="px-4 py-3">
                    {student.classroom_name ? (
                      <span className="text-sm text-gray-900 font-medium">
                        {student.classroom_name}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-400">Not assigned</span>
                    )}
                  </td>

                  {/* Mode */}
                  <td className="px-4 py-3">
                    <span className="text-sm text-gray-900 font-medium capitalize">
                      {student.mode_of_learning}
                    </span>
                  </td>

                  {/* Balance */}
                  <td className="px-4 py-3">
                    <span className="text-sm text-gray-900 font-medium">
                      KSh {student.account_balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
                        student.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : student.status === 'inactive'
                          ? 'bg-gray-100 text-gray-700'
                          : student.status === 'graduated'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-orange-100 text-orange-700'
                      }`}
                    >
                      {student.status === 'active' && <CheckCircle className="w-3 h-3" />}
                      {student.status.charAt(0).toUpperCase() + student.status.slice(1)}
                    </span>
                  </td>

                  {/* Action */}
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/school/students/${student.id}`);
                        }}
                        className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-700 hover:bg-blue-100 rounded-lg transition-colors"
                        title="View Details"
                      >
                        <FileText className="w-4 h-4" />
                        <span>View</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Loading More Indicator */}
      {loadingMore && students.length > 0 && (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="w-6 h-6 animate-spin text-school-primary-navy" />
          <span className="ml-2 text-sm text-gray-600">Loading more students...</span>
        </div>
      )}

      {/* End of list indicator */}
      {!loading && !loadingMore && students.length > 0 && !hasMore && (
        <div className="text-center py-6">
          <p className="text-sm text-gray-500">
            Showing all {totalCount} student{totalCount !== 1 ? 's' : ''}
          </p>
        </div>
      )}

      {/* Add Student Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowAddModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl overflow-hidden flex flex-col" style={{ maxHeight: '90vh' }}>
            <div className="px-5 py-4 flex items-center justify-between flex-shrink-0" style={{ backgroundColor: '#D0E76A' }}>
              <h2 className="text-lg font-semibold text-gray-900">Add Student</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <form onSubmit={handleAddStudent} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>First Name *</Label>
                    <Input
                      required
                      value={formData.first_name}
                      onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Last Name *</Label>
                    <Input
                      required
                      value={formData.last_name}
                      onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <Label>Middle Name</Label>
                  <Input
                    value={formData.middle_name}
                    onChange={(e) => setFormData({ ...formData, middle_name: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Admission Number *</Label>
                    <Input
                      required
                      value={formData.admission_number}
                      onChange={(e) => setFormData({ ...formData, admission_number: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Date of Birth</Label>
                    <Input
                      type="date"
                      value={formData.date_of_birth}
                      onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Email</Label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Phone</Label>
                    <Input
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Gender *</Label>
                    <select
                      required
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <Label>Mode of Learning *</Label>
                    <select
                      required
                      value={formData.mode_of_learning}
                      onChange={(e) => setFormData({ ...formData, mode_of_learning: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    >
                      <option value="day">Day</option>
                      <option value="boarding">Boarding</option>
                    </select>
                  </div>
                </div>

                <div>
                  <Label>Classroom</Label>
                  <SearchableSelect
                    options={classrooms.map(c => ({ value: c.id.toString(), label: c.name }))}
                    value={formData.current_class?.toString() || ''}
                    onChange={(value) => setFormData({ ...formData, current_class: value ? parseInt(value.toString()) : null })}
                    placeholder="Select classroom..."
                  />
                </div>

                <div className="flex items-center gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
                  >
                    Add Student
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Filter Modal */}
      {showFilterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowFilterModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl overflow-hidden flex flex-col" style={{ maxHeight: '90vh' }}>
            <div className="px-5 py-4 flex items-center justify-between flex-shrink-0" style={{ backgroundColor: '#D0E76A' }}>
              <h2 className="text-lg font-semibold text-gray-900">Filter Students</h2>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Order By</Label>
                    <select
                      value={filters.order_by}
                      onChange={(e) => setFilters({ ...filters, order_by: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    >
                      <option value="name">Name</option>
                      <option value="admission_number">Admission</option>
                    </select>
                  </div>
                  <div>
                    <Label>Order</Label>
                    <select
                      value={filters.order}
                      onChange={(e) => setFilters({ ...filters, order: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    >
                      <option value="asc">Ascending</option>
                      <option value="desc">Descending</option>
                    </select>
                  </div>
                </div>

                <div>
                  <Label>Status</Label>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                  >
                    <option value="">All Statuses</option>
                    {STATUS_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Gender</Label>
                    <select
                      value={filters.gender}
                      onChange={(e) => setFilters({ ...filters, gender: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    >
                      <option value="">All Genders</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <Label>Mode of Learning</Label>
                    <select
                      value={filters.mode_of_learning}
                      onChange={(e) => setFilters({ ...filters, mode_of_learning: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    >
                      <option value="">All Modes</option>
                      <option value="day">Day</option>
                      <option value="boarding">Boarding</option>
                    </select>
                  </div>
                </div>

                <div>
                  <Label>Classroom</Label>
                  <SearchableSelect
                    options={classrooms.map(c => ({ value: c.id.toString(), label: c.name }))}
                    value={filters.classroom?.toString() || ''}
                    onChange={(value) => setFilters({ ...filters, classroom: value ? parseInt(value.toString()) : null })}
                    placeholder="Search classroom..."
                  />
                </div>

                <div>
                  <Label>Academic Year</Label>
                  <SearchableSelect
                    options={academicYears.map(y => ({ value: y.id.toString(), label: y.name }))}
                    value={filters.academic_year?.toString() || ''}
                    onChange={(value) => setFilters({ ...filters, academic_year: value ? parseInt(value.toString()) : null })}
                    placeholder="Search academic year..."
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="without_parent"
                    checked={filters.without_parent}
                    onChange={(e) => setFilters({ ...filters, without_parent: e.target.checked })}
                    className="w-4 h-4 text-school-primary-navy rounded border-gray-300 focus:ring-school-primary-navy"
                  />
                  <Label htmlFor="without_parent" className="cursor-pointer">
                    Only students without a parent
                  </Label>
                </div>

                <div className="flex items-center gap-3 pt-4 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={clearFilters}
                    className="flex-1"
                  >
                    Clear All
                  </Button>
                  <Button
                    onClick={applyFilter}
                    className="flex-1 bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
                  >
                    Apply Filter
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 flex items-center justify-between" style={{ backgroundColor: '#D0E76A' }}>
              <h2 className="text-lg font-semibold text-gray-900">Exports</h2>
              <button
                onClick={() => setShowExportModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <Label>Status</Label>
                <select
                  value={exportStatus}
                  onChange={(e) => setExportStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                >
                  <option value="">All Statuses</option>
                  {STATUS_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowExportModal(false)}
                  className="flex-1"
                  disabled={exporting}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleExport}
                  className="flex-1 bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
                  disabled={exporting}
                >
                  {exporting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 mr-2" />
                      Submit
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cross-Branch Assign Modal */}
      {showCrossBranchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowCrossBranchModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-xl overflow-hidden flex flex-col" style={{ maxHeight: '90vh' }}>
            <div className="px-5 py-4 flex items-center justify-between flex-shrink-0" style={{ backgroundColor: '#D0E76A' }}>
              <h2 className="text-lg font-semibold text-gray-900">Cross-Branch Assign</h2>
              <button
                type="button"
                onClick={() => setShowCrossBranchModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div>
                <Label className="mb-2">
                  Target Branch <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={targetBranch?.toString() || ''}
                  onValueChange={(value) => setTargetBranch(value ? parseInt(value) : null)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select target branch..." />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((branch) => (
                      <SelectItem key={branch.id} value={branch.id.toString()}>
                        {branch.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-50 flex items-center justify-end gap-3 flex-shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCrossBranchModal(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCrossBranchAssign}
                disabled={submitting}
                className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Submit'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Allocate Classroom Modal */}
      {showAllocateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowAllocateModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-xl overflow-hidden flex flex-col" style={{ maxHeight: '90vh' }}>
            <div className="px-5 py-4 flex items-center justify-between flex-shrink-0" style={{ backgroundColor: '#D0E76A' }}>
              <h2 className="text-lg font-semibold text-gray-900">Allocate Classroom</h2>
              <button
                type="button"
                onClick={() => setShowAllocateModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <Label className="mb-2">
                  Classroom <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={allocateClassroom?.toString() || ''}
                  onValueChange={(value) => setAllocateClassroom(value ? parseInt(value) : null)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Search and select classroom..." />
                  </SelectTrigger>
                  <SelectContent>
                    {classrooms.length === 0 ? (
                      <div className="px-2 py-3 text-sm text-gray-500 text-center">
                        No classrooms available
                      </div>
                    ) : (
                      classrooms.map((classroom) => (
                        <SelectItem key={classroom.id} value={classroom.id.toString()}>
                          {classroom.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-start gap-2 pt-2">
                <input
                  type="checkbox"
                  id="setAsCurrentClassroom"
                  checked={setAsCurrentClassroom}
                  onChange={(e) => setSetAsCurrentClassroom(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded border-gray-300 text-school-primary-navy focus:ring-school-primary-navy"
                />
                <label htmlFor="setAsCurrentClassroom" className="text-sm text-gray-700 cursor-pointer">
                  <span className="font-medium">Set as Current Classroom</span>
                  <p className="text-xs text-gray-500 mt-0.5">
                    If checked, students will be moved to this classroom immediately
                  </p>
                </label>
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-50 flex items-center justify-end gap-3 flex-shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAllocateModal(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAllocateClassroom}
                disabled={submitting}
                className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Submit'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Update Modal */}
      {showBatchUpdateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowBatchUpdateModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-xl overflow-hidden flex flex-col" style={{ maxHeight: '90vh' }}>
            <div className="px-5 py-4 flex items-center justify-between flex-shrink-0" style={{ backgroundColor: '#D0E76A' }}>
              <h2 className="text-lg font-semibold text-gray-900">Batch Update</h2>
              <button
                type="button"
                onClick={() => setShowBatchUpdateModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Field <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={batchUpdateField}
                    onChange={(e) => {
                      setBatchUpdateField(e.target.value);
                      setBatchUpdateValue('');
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                  >
                    <option value="status">Status</option>
                    <option value="mode_of_learning">Mode of Learning</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Value <span className="text-red-500">*</span>
                  </label>
                  {batchUpdateField === 'status' ? (
                    <select
                      value={batchUpdateValue}
                      onChange={(e) => setBatchUpdateValue(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    >
                      <option value="">Select status</option>
                      {STATUS_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  ) : (
                    <select
                      value={batchUpdateValue}
                      onChange={(e) => setBatchUpdateValue(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    >
                      <option value="">Select mode</option>
                      <option value="day">Day</option>
                      <option value="boarding">Boarding</option>
                    </select>
                  )}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-50 flex items-center justify-end gap-3 flex-shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowBatchUpdateModal(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleBatchUpdate}
                disabled={submitting}
                className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Submit'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
