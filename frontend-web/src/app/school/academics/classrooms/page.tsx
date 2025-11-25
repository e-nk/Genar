'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  Plus,
  Users,
  Search,
  X,
  GraduationCap,
  ChevronRight,
  MessageSquare,
  Filter,
  ChevronDown,
  ArrowUpCircle,
  Check,
  Eye,
  Zap,
  WholeWord,
  Calendar,
  Send,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import SearchableMultiSelect from '@/components/SearchableMultiSelect';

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
  created_at: string;
}

interface AcademicYear {
  id: number;
  name: string;
  curriculum: number;
  curriculum_name: string;
  curriculum_code: string;
  is_active: boolean;
}

interface CurriculumLevel {
  id: number;
  name: string;
  abbreviation: string;
  level_number: number;
}

interface Stream {
  id: number;
  name: string;
  abbreviation: string;
}

interface Employee {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  employee_id: string;
  job_title: string;
}

interface Subject {
  id: number;
  name: string;
  code: string;
  curriculum: number;
}

export default function ClassroomsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterYearId, setFilterYearId] = useState<number | null>(null);
  const [selectedClassrooms, setSelectedClassrooms] = useState<number[]>([]);

  // Modals state
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPromoteModal, setShowPromoteModal] = useState(false);
  const [showBatchSubjectsModal, setShowBatchSubjectsModal] = useState(false);
  const [promoteYearId, setPromoteYearId] = useState<number | null>(null);
  const [promoting, setPromoting] = useState(false);

  // Modal state
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [levels, setLevels] = useState<CurriculumLevel[]>([]);
  const [streams, setStreams] = useState<Stream[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [selectedLevels, setSelectedLevels] = useState<number[]>([]);
  const [selectedStreams, setSelectedStreams] = useState<number[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);

  // Batch actions state
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<number[]>([]);
  const [batchAction, setBatchAction] = useState<'add' | 'remove'>('add');
  const [batchProcessing, setBatchProcessing] = useState(false);

  // Filter modal temp state
  const [tempFilterYearId, setTempFilterYearId] = useState<number | null>(null);

  // SMS modal state
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [smsType, setSmsType] = useState<'general' | 'student_balance' | 'assessment_report'>('general');
  const [smsRecipients, setSmsRecipients] = useState<string[]>([]);
  const [smsMessage, setSmsMessage] = useState('');
  const [smsRecipientInput, setSmsRecipientInput] = useState('');
  const [showSmsPreview, setShowSmsPreview] = useState(false);

  // Memoized fetch function to prevent stale closures
  const fetchClassrooms = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const data = await api.get<{ classes: Classroom[] }>('/api/school/academics/classrooms/');
      setClassrooms(data.classes);
    } catch (error) {
      toast.error('Failed to load classrooms');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchClassrooms();
    fetchAcademicYears();
  }, [fetchClassrooms]);

  // Refetch when page becomes visible (handles browser tab switching and navigation back)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchClassrooms(false); // Silent refresh without loading spinner
      }
    };

    const handleFocus = () => {
      fetchClassrooms(false); // Silent refresh on window focus
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchClassrooms]);

  const fetchAcademicYears = async () => {
    try {
      const data = await api.get<{ academic_years: AcademicYear[] }>('/api/school/academics/academic-years/');
      setAcademicYears(data.academic_years.filter(y => y.is_active));
    } catch (error) {
      toast.error('Failed to load academic years');
    }
  };

  const fetchLevelsForCurriculum = async (curriculumId: number) => {
    try {
      const data = await api.get<{ levels: CurriculumLevel[] }>(`/api/school/academics/curricula/${curriculumId}/levels/`);
      setLevels(data.levels);
    } catch (error) {
      toast.error('Failed to load curriculum levels');
    }
  };

  const fetchStreams = async () => {
    try {
      const data = await api.get<{ streams: Stream[] }>('/api/school/academics/streams/');
      setStreams(data.streams);
    } catch (error) {
      toast.error('Failed to load streams');
    }
  };

  const fetchEmployees = async () => {
    try {
      const data = await api.get<{ employees: Employee[] }>('/api/school/employees/');
      setEmployees(data.employees);
    } catch (error) {
      toast.error('Failed to load employees');
    }
  };

  const handleAddClassroomClick = async () => {
    setShowCreateModal(true);
    await Promise.all([fetchStreams(), fetchEmployees()]);
  };

  const handlePromoteStudentsClick = () => {
    setShowPromoteModal(true);
  };

  const handleSelectAll = () => {
    if (selectedClassrooms.length === filteredClassrooms.length) {
      setSelectedClassrooms([]);
    } else {
      setSelectedClassrooms(filteredClassrooms.map(c => c.id));
    }
  };

  const handleSelectClassroom = (classroomId: number) => {
    setSelectedClassrooms(prev =>
      prev.includes(classroomId)
        ? prev.filter(id => id !== classroomId)
        : [...prev, classroomId]
    );
  };

  const fetchSubjects = async (curriculumId: number) => {
    try {
      const data = await api.get<{ subjects: Subject[] }>(`/api/school/academics/curricula/${curriculumId}/subjects/`);
      setSubjects(data.subjects);
    } catch (error) {
      toast.error('Failed to load subjects');
    }
  };

  const handleBatchSubjectsClick = async () => {
    // Get curriculum from first selected classroom
    const selectedClassroom = classrooms.find(c => c.id === selectedClassrooms[0]);
    if (selectedClassroom) {
      const year = academicYears.find(y => y.id === selectedClassroom.academic_year);
      if (year && year.curriculum) {
        await fetchSubjects(year.curriculum);
      }
    }
    setShowBatchSubjectsModal(true);
  };

  const handleBatchSubjectsSubmit = async () => {
    if (selectedSubjects.length === 0) {
      toast.error('Please select at least one subject');
      return;
    }

    setBatchProcessing(true);

    try {
      const endpoint = batchAction === 'add'
        ? '/api/school/academics/classrooms/batch-assign-subjects'
        : '/api/school/academics/classrooms/batch-remove-subjects';

      const response = await api.post(endpoint, {
        classroom_ids: selectedClassrooms,
        subject_ids: selectedSubjects
      });

      toast.success(response.message || `Subjects ${batchAction === 'add' ? 'assigned' : 'removed'} successfully`);
      setShowBatchSubjectsModal(false);
      setSelectedSubjects([]);
      setSelectedClassrooms([]);
      setBatchAction('add'); // Reset to default
      fetchClassrooms();
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || `Failed to ${batchAction} subjects`;
      toast.error(errorMessage);
    } finally {
      setBatchProcessing(false);
    }
  };

  const handlePromoteStudents = async () => {
    if (!promoteYearId) {
      toast.error('Please select an academic year');
      return;
    }

    setPromoting(true);

    try {
      const response = await api.post('/api/school/academics/classrooms/promote-all/', {
        academic_year: promoteYearId
      });

      toast.success(response.message || 'Students promoted successfully');
      setShowPromoteModal(false);
      setPromoteYearId(null);
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || 'Failed to promote students';
      toast.error(errorMessage);
    } finally {
      setPromoting(false);
    }
  };

  const handleSmsClick = () => {
    setShowSmsModal(true);
  };

  const handleCloseSmsModal = () => {
    setShowSmsModal(false);
    setSmsType('general');
    setSmsRecipients([]);
    setSmsMessage('');
    setSmsRecipientInput('');
    setShowSmsPreview(false);
  };

  const handleAddRecipient = () => {
    const trimmed = smsRecipientInput.trim();
    if (trimmed && !smsRecipients.includes(trimmed)) {
      setSmsRecipients([...smsRecipients, trimmed]);
      setSmsRecipientInput('');
    }
  };

  const handleRemoveRecipient = (recipient: string) => {
    setSmsRecipients(smsRecipients.filter(r => r !== recipient));
  };

  const handleSmsSubmit = () => {
    toast.info('SMS sending will be implemented soon!');
    handleCloseSmsModal();
  };

  const handleFilterClick = () => {
    setTempFilterYearId(filterYearId);
    setShowFilterModal(true);
  };

  const handleApplyFilter = () => {
    setFilterYearId(tempFilterYearId);
    setShowFilterModal(false);
  };

  const handleYearChange = async (yearId: number) => {
    setSelectedYear(yearId);
    setSelectedLevels([]);
    setLevels([]);

    const year = academicYears.find(y => y.id === yearId);
    if (year && year.curriculum) {
      await fetchLevelsForCurriculum(year.curriculum);
    }
  };

  const toggleLevel = (levelId: number) => {
    setSelectedLevels(prev =>
      prev.includes(levelId)
        ? prev.filter(id => id !== levelId)
        : [...prev, levelId]
    );
  };

  const toggleStream = (streamId: number) => {
    setSelectedStreams(prev =>
      prev.includes(streamId)
        ? prev.filter(id => id !== streamId)
        : [...prev, streamId]
    );
  };

  const handleCreateClassrooms = async () => {
    if (!selectedYear || selectedLevels.length === 0 || selectedStreams.length === 0) {
      toast.error('Please select academic year, at least one level, and at least one stream');
      return;
    }

    setCreating(true);

    try {
      const payload: any = {
        academic_year: selectedYear,
        curriculum_levels: selectedLevels,
        streams: selectedStreams
      };

      // Add teacher if selected
      if (selectedTeacher) {
        payload.class_teacher = selectedTeacher;
      }

      const response = await api.post('/api/school/academics/classrooms/create/', payload);

      toast.success(response.message || 'Classrooms created successfully');
      setShowCreateModal(false);
      setSelectedYear(null);
      setSelectedLevels([]);
      setSelectedStreams([]);
      setSelectedTeacher(null);
      setLevels([]);
      fetchClassrooms();
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || 'Failed to create classrooms';
      toast.error(errorMessage);
    } finally {
      setCreating(false);
    }
  };

  const filteredClassrooms = classrooms.filter(classroom => {
    // Filter by academic year if selected
    if (filterYearId && classroom.academic_year !== filterYearId) {
      return false;
    }

    // Filter by search query
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      classroom.name.toLowerCase().includes(query) ||
      classroom.code.toLowerCase().includes(query) ||
      classroom.curriculum_name.toLowerCase().includes(query) ||
      classroom.level_name.toLowerCase().includes(query) ||
      classroom.stream_name.toLowerCase().includes(query)
    );
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading classrooms...</p>
        </div>
      </div>
    );
  }

  const combinationsCount = selectedLevels.length * selectedStreams.length;
  const selectedFilterYear = academicYears.find(y => y.id === filterYearId);

  return (
    <>
      <A4Container>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Classrooms</h1>
            <p className="text-sm text-gray-600 mt-1">
              Manage your school's classrooms and class groups
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Batch Actions - show when classrooms are selected */}
            {selectedClassrooms.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-colors text-sm">
                    <Zap className="w-4 h-4" />
                    Batch Action ({selectedClassrooms.length})
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuItem
                    onClick={handleBatchSubjectsClick}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add / Remove Subjects</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* SMS Button */}
            <button
              onClick={handleSmsClick}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-100 text-gray-700 font-medium hover:bg-gray-200 transition-colors"
            >
              <MessageSquare className="w-4 h-4" />
              SMS
            </button>

            {/* Filter Button */}
            <button
              onClick={handleFilterClick}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-100 text-gray-700 font-medium hover:bg-gray-200 transition-colors"
            >
              <Filter className="w-4 h-4" />
              {selectedFilterYear ? `${selectedFilterYear.name}` : 'Filter'}
            </button>

            {/* Actions Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: '#1E293B' }}
                >
                  Actions
                  <ChevronDown className="w-4 h-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuItem onClick={handleAddClassroomClick} className="flex items-center gap-2 cursor-pointer">
                  <Plus className="w-4 h-4" />
                  <span>Add Classroom</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handlePromoteStudentsClick} className="flex items-center gap-2 cursor-pointer">
                  <ArrowUpCircle className="w-4 h-4" />
                  <span>Promote All Students</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search classrooms by name, code, curriculum, level, or stream..."
            className="pl-10"
          />
        </div>

        {/* Results Count */}
        {(searchQuery || filterYearId) && (
          <p className="text-sm text-gray-600">
            Found {filteredClassrooms.length} classroom{filteredClassrooms.length !== 1 ? 's' : ''}
            {filterYearId && ` in ${selectedFilterYear?.name}`}
          </p>
        )}

        {/* Empty State */}
        {filteredClassrooms.length === 0 && !searchQuery && !filterYearId ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: '#E0F2FE' }}>
              <Users className="w-8 h-8" style={{ color: '#1E293B' }} />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Classrooms Yet</h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              Get started by creating classrooms. You can select multiple levels and streams to create many classrooms at once.
            </p>
            <button
              onClick={handleAddClassroomClick}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
              style={{ backgroundColor: '#1E293B' }}
            >
              <Plus className="w-5 h-5" />
              Create Classrooms
            </button>
          </div>
        ) : filteredClassrooms.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <Search className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600">No classrooms match your filters</p>
          </div>
        ) : (
          /* Table View */
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-2 py-1.5 text-left text-xs font-medium text-gray-700 uppercase tracking-wider w-12">
                    <Checkbox
                      checked={selectedClassrooms.length === filteredClassrooms.length && filteredClassrooms.length > 0}
                      onCheckedChange={handleSelectAll}
                    />
                  </th>
                  <th className="px-2 py-1.5 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-2 py-1.5 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    ID
                  </th>
                  <th className="px-2 py-1.5 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Active
                  </th>
                  <th className="px-2 py-1.5 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Total
                  </th>
                  <th className="px-2 py-1.5 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredClassrooms.map((classroom) => (
                  <tr
                    key={classroom.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-2 py-1.5">
                      <Checkbox
                        checked={selectedClassrooms.includes(classroom.id)}
                        onCheckedChange={() => handleSelectClassroom(classroom.id)}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <div className="flex items-center gap-2">
                        <div
                          className="p-1.5 rounded-lg flex-shrink-0"
                          style={{ backgroundColor: '#D0E76A' }}
                        >
                          <GraduationCap className="w-3.5 h-3.5 text-gray-800" />
                        </div>
                        <p className="text-sm font-medium text-gray-900">{classroom.name}</p>
                      </div>
                    </td>
                    <td className="px-2 py-1.5 text-xs text-gray-700 font-mono">
                      {classroom.code}
                    </td>
                    <td className="px-2 py-1.5 text-xs text-gray-700">
                      {classroom.active_students_count}
                    </td>
                    <td className="px-2 py-1.5 text-xs text-gray-700">
                      {classroom.total_students_count}
                    </td>
                    <td className="px-2 py-1.5">
                      <button
                        onClick={() => router.push(`/school/academics/classrooms/${classroom.id}`)}
                        className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
                        style={{ color: '#1E293B' }}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </A4Container>

      {/* Filter Modal */}
      {showFilterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowFilterModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Header */}
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-lg font-semibold text-gray-900">Filter Classrooms</h2>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Academic Year
              </label>
              <select
                value={tempFilterYearId || ''}
                onChange={(e) => setTempFilterYearId(e.target.value ? Number(e.target.value) : null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
              >
                <option value="">All Years</option>
                {academicYears.map(year => (
                  <option key={year.id} value={year.id}>
                    {year.name} {year.curriculum_name}
                  </option>
                ))}
              </select>
            </div>

            {/* Footer */}
            <div className="px-5 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyFilter}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
                style={{ backgroundColor: '#1E293B' }}
              >
                Apply Filter
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Classrooms Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowCreateModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-[90vw] sm:max-w-md md:max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Create Classrooms</h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Academic Year */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Academic Year <span className="text-red-500">*</span>
                </label>
                <Select
                  value={selectedYear?.toString() || ''}
                  onValueChange={(value) => handleYearChange(Number(value))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select academic year" />
                  </SelectTrigger>
                  <SelectContent>
                    {academicYears.map(year => (
                      <SelectItem key={year.id} value={year.id.toString()}>
                        {year.name} {year.curriculum_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Curriculum Levels */}
              {levels.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Curriculum Levels <span className="text-red-500">*</span>
                  </label>
                  <SearchableMultiSelect
                    options={levels.map(level => ({
                      value: level.id.toString(),
                      label: level.name,
                      description: level.abbreviation
                    }))}
                    value={selectedLevels.map(id => id.toString())}
                    onChange={(values) => setSelectedLevels(values.map(v => Number(v)))}
                    placeholder="Select curriculum levels"
                  />
                </div>
              )}

              {/* Streams */}
              {streams.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Streams <span className="text-red-500">*</span>
                  </label>
                  <SearchableMultiSelect
                    options={streams.map(stream => ({
                      value: stream.id.toString(),
                      label: stream.name,
                      description: stream.abbreviation
                    }))}
                    value={selectedStreams.map(id => id.toString())}
                    onChange={(values) => setSelectedStreams(values.map(v => Number(v)))}
                    placeholder="Select streams"
                  />
                </div>
              )}

              {/* Assign Teacher */}
              {employees.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Assign Teacher (Optional)
                  </label>
                  <Select
                    value={selectedTeacher?.toString() || ''}
                    onValueChange={(value) => setSelectedTeacher(value ? Number(value) : null)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="No teacher assigned" />
                    </SelectTrigger>
                    <SelectContent>
                      {employees.map(employee => (
                        <SelectItem key={employee.id} value={employee.id.toString()}>
                          {employee.full_name} - {employee.job_title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-500 mt-1">
                    {combinationsCount > 1
                      ? 'Will be assigned to all created classrooms'
                      : 'Select a teacher for this classroom'}
                  </p>
                </div>
              )}

              {/* Summary */}
              {combinationsCount > 0 && (
                <div className="p-3 rounded-lg border border-gray-200 bg-gray-50">
                  <p className="text-xs font-medium text-gray-700">
                    <span className="text-lg font-bold text-gray-900">{combinationsCount}</span> classroom{combinationsCount !== 1 ? 's' : ''} will be created
                  </p>
                  <p className="text-xs text-gray-600 mt-0.5">
                    {selectedLevels.length} level{selectedLevels.length !== 1 ? 's' : ''} × {selectedStreams.length} stream{selectedStreams.length !== 1 ? 's' : ''}
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-sm text-gray-700 font-medium hover:bg-gray-200 rounded-lg transition-colors"
                disabled={creating}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateClassrooms}
                disabled={creating || !selectedYear || selectedLevels.length === 0 || selectedStreams.length === 0}
                className="px-4 py-2 text-sm rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {creating ? 'Creating...' : `Create ${combinationsCount || ''} Classroom${combinationsCount !== 1 ? 's' : ''}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Promote Modal */}
      {showPromoteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowPromoteModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Header */}
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-lg font-semibold text-gray-900">Promote</h2>
              <button
                type="button"
                onClick={() => setShowPromoteModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-5">
              <p className="text-sm text-gray-600">
                Promote ALL ACTIVE learners to the next academic level
              </p>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Current Academic Year <span className="text-red-500">*</span>
                </label>
                <select
                  value={promoteYearId || ''}
                  onChange={(e) => setPromoteYearId(Number(e.target.value))}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
                >
                  <option value="">Select academic year</option>
                  {academicYears.map(year => (
                    <option key={year.id} value={year.id}>
                      {year.name} {year.curriculum_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowPromoteModal(false)}
                className="px-5 py-2.5 text-gray-700 font-medium hover:bg-gray-200 rounded-lg transition-colors"
                disabled={promoting}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePromoteStudents}
                disabled={promoting || !promoteYearId}
                className="px-5 py-2.5 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {promoting ? 'Promoting...' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Add/Remove Subjects Modal */}
      {showBatchSubjectsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowBatchSubjectsModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-sm max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <div>
                <h2 className="text-base font-semibold text-gray-900">Subjects</h2>
                <p className="text-xs text-gray-700">
                  {selectedClassrooms.length} classroom{selectedClassrooms.length !== 1 ? 's' : ''} selected
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBatchSubjectsModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Action Type Selection */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Action <span className="text-red-500">*</span>
                </label>
                <Select
                  value={batchAction}
                  onValueChange={(value) => setBatchAction(value as 'add' | 'remove')}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select action" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="add">Add Subjects</SelectItem>
                    <SelectItem value="remove">Remove Subjects</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Subjects */}
              {subjects.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Subjects <span className="text-red-500">*</span>
                  </label>
                  <SearchableMultiSelect
                    options={subjects.map(subject => ({
                      value: subject.id.toString(),
                      label: subject.name
                    }))}
                    value={selectedSubjects.map(id => id.toString())}
                    onChange={(values) => setSelectedSubjects(values.map(v => Number(v)))}
                    placeholder="Select subjects"
                  />
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowBatchSubjectsModal(false)}
                disabled={batchProcessing}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBatchSubjectsSubmit}
                disabled={batchProcessing || selectedSubjects.length === 0}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {batchProcessing
                  ? `${batchAction === 'add' ? 'Adding' : 'Removing'}...`
                  : batchAction === 'add' ? 'Add' : 'Remove'
                }
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SMS Modal */}
      {showSmsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={handleCloseSmsModal}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-6 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Send SMS</h2>
              <button
                type="button"
                onClick={handleCloseSmsModal}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Type Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type
                </label>
                <select
                  value={smsType}
                  onChange={(e) => setSmsType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm"
                >
                  <option value="general">General</option>
                  <option value="student_balance">Student Balance</option>
                  <option value="assessment_report">Assessment Report</option>
                </select>
              </div>

              {/* Recipients */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Recipients
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={smsRecipientInput}
                    onChange={(e) => setSmsRecipientInput(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddRecipient();
                      }
                    }}
                    placeholder="Type phone number and press Enter"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleAddRecipient}
                    className="px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 text-sm font-medium"
                  >
                    Add
                  </button>
                </div>
                {smsRecipients.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {smsRecipients.map((recipient, index) => (
                      <div
                        key={index}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded text-sm"
                      >
                        <span>{recipient}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveRecipient(recipient)}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Message */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message
                </label>
                <textarea
                  value={smsMessage}
                  onChange={(e) => setSmsMessage(e.target.value)}
                  placeholder="Type your message here..."
                  rows={5}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm resize-none"
                />

                {/* Character Count and Preview */}
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-1 text-sm text-gray-600">
                    <WholeWord className="w-4 h-4" />
                    <span>{smsMessage.length} characters</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSmsPreview(!showSmsPreview)}
                    className="flex items-center gap-1 text-sm text-school-primary-navy hover:underline"
                  >
                    <Eye className="w-4 h-4" />
                    {showSmsPreview ? 'Hide' : 'Preview'}
                  </button>
                </div>

                {/* Preview Box */}
                {showSmsPreview && smsMessage && (
                  <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                    <p className="text-xs font-medium text-gray-700 mb-1">Preview:</p>
                    <p className="text-sm text-gray-900 whitespace-pre-wrap">{smsMessage}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between bg-gray-50">
              <button
                type="button"
                className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-800"
              >
                <Calendar className="w-4 h-4" />
                Send this later?
              </button>
              <button
                type="button"
                onClick={handleSmsSubmit}
                className="flex items-center gap-2 px-6 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 font-medium text-sm"
              >
                <Send className="w-4 h-4" />
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
