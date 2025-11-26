'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowLeft,
  Users,
  User,
  Edit,
  Building,
  Hash,
  Search,
  Eye,
  UserCircle,
  MessageSquare,
  ChevronDown,
  Download,
  Trash2,
  UserPlus,
  X,
  Check,
  Zap,
  BookOpen,
  UserMinus,
  GitBranch,
  ThumbsUp,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import SearchableSelect from '@/components/SearchableSelect';
import SearchableMultiSelect from '@/components/SearchableMultiSelect';
import A4Container from '@/components/A4Container';
import { useConfirm } from '@/components/ui/confirm-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Classroom {
  id: number;
  name: string;
  code: string;
  branch_name: string;
  academic_year: number;
  academic_year_name: string;
  curriculum: number;
  curriculum_name: string;
  curriculum_code: string;
  level_name: string;
  stream_name: string;
  stream_abbreviation: string;
  teacher_name: string | null;
  active_students_count: number;
  total_students_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface Student {
  id: number;
  full_name: string;
  admission_number: string;
  gender: string;
  status: string;
  profile_picture: string | null;
  account_balance: number;
  mode_of_learning: string;
  country: string;
  religion: string;
  date_of_birth: string;
  unique_personal_identification: string;
}

interface StudentWithContacts extends Student {
  parent1_name?: string;
  parent1_phone?: string;
  parent1_email?: string;
  parent2_name?: string;
  parent2_phone?: string;
  parent2_email?: string;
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

interface ClassroomOption {
  id: number;
  name: string;
  code: string;
  branch_name: string;
  academic_year_name: string;
  level_name: string;
  stream_name: string;
}

interface Subject {
  id: number;
  name: string;
  code: string;
  is_compulsory: boolean;
}

interface Employee {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  employee_id: string;
  job_title: string;
}

export default function ClassroomDetailPage() {
  const router = useRouter();
  const params = useParams();
  const classroomId = params.id as string;
  const confirm = useConfirm();

  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [showBatchActionsMenu, setShowBatchActionsMenu] = useState(false);
  const [selectedStudents, setSelectedStudents] = useState<number[]>([]);

  // Refs for click-outside handling
  const actionsMenuRef = useRef<HTMLDivElement>(null);
  const batchActionsMenuRef = useRef<HTMLDivElement>(null);

  // Update modal state
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [levels, setLevels] = useState<CurriculumLevel[]>([]);
  const [streams, setStreams] = useState<Stream[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<number | null>(null);
  const [selectedStream, setSelectedStream] = useState<number | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<number | null>(null);
  const [updating, setUpdating] = useState(false);

  // Batch action modals state
  const [showAllocateModal, setShowAllocateModal] = useState(false);
  const [showCrossBranchModal, setShowCrossBranchModal] = useState(false);
  const [showSubjectsModal, setShowSubjectsModal] = useState(false);
  const [classrooms, setClassrooms] = useState<ClassroomOption[]>([]);
  const [allClassrooms, setAllClassrooms] = useState<ClassroomOption[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classroomSearchQuery, setClassroomSearchQuery] = useState('');
  const [crossBranchSearchQuery, setCrossBranchSearchQuery] = useState('');
  const [subjectSearchQuery, setSubjectSearchQuery] = useState('');
  const [selectedClassroomId, setSelectedClassroomId] = useState<number | null>(null);
  const [setAsCurrentClassroom, setSetAsCurrentClassroom] = useState(false);
  const [subjectAction, setSubjectAction] = useState<'add' | 'remove'>('add');
  const [selectedSubjects, setSelectedSubjects] = useState<number[]>([]);
  const [processingBatchAction, setProcessingBatchAction] = useState(false);

  useEffect(() => {
    fetchClassroom();
    fetchStudents();
  }, [classroomId]);

  // Handle click outside to close dropdown menus
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target as Node)) {
        setShowActionsMenu(false);
      }
      if (batchActionsMenuRef.current && !batchActionsMenuRef.current.contains(event.target as Node)) {
        setShowBatchActionsMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Refetch when page becomes visible (handles browser tab switching and navigation back)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchClassroom();
        fetchStudents();
      }
    };

    const handleFocus = () => {
      fetchClassroom();
      fetchStudents();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [classroomId]);

  const fetchClassroom = async () => {
    try {
      const data = await api.get<Classroom>(`/api/school/academics/classrooms/${classroomId}`);
      setClassroom(data);
    } catch (error) {
      toast.error('Failed to load classroom');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    setStudentsLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('classroom', classroomId);

      const data = await api.get<{ students: Student[]; count: number }>(
        `/api/school/students?${params.toString()}`
      );
      setStudents(data.students);
    } catch (error) {
      toast.error('Failed to load students');
    } finally {
      setStudentsLoading(false);
    }
  };

  const fetchAcademicYears = async () => {
    try {
      const data = await api.get<{ academic_years: AcademicYear[] }>('/api/school/academics/academic-years/');
      const activeYears = data.academic_years.filter(y => y.is_active);
      setAcademicYears(activeYears);
      return activeYears;
    } catch (error) {
      toast.error('Failed to load academic years');
      return [];
    }
  };

  const fetchLevelsForCurriculum = async (curriculumId: number) => {
    try {
      const data = await api.get<{ levels: CurriculumLevel[] }>(`/api/school/academics/curricula/${curriculumId}/levels/`);
      setLevels(data.levels);
      return data.levels;
    } catch (error) {
      toast.error('Failed to load curriculum levels');
      return [];
    }
  };

  const fetchStreams = async () => {
    try {
      const data = await api.get<{ streams: Stream[] }>('/api/school/academics/streams/');
      setStreams(data.streams);
      return data.streams;
    } catch (error) {
      toast.error('Failed to load streams');
      return [];
    }
  };

  const fetchEmployees = async () => {
    try {
      const data = await api.get<{ employees: Employee[] }>('/api/school/employees/');
      setEmployees(data.employees);
      return data.employees;
    } catch (error) {
      toast.error('Failed to load employees');
      return [];
    }
  };

  const handleUpdateClick = async () => {
    setShowActionsMenu(false);

    if (!classroom) return;

    // Fetch all necessary data and use the returned values
    const [fetchedYears, fetchedStreams, fetchedEmployees] = await Promise.all([
      fetchAcademicYears(),
      fetchStreams(),
      fetchEmployees()
    ]);

    // Set the selected year
    setSelectedYear(classroom.academic_year);

    // Find the year and fetch its levels
    const year = fetchedYears.find(y => y.id === classroom.academic_year);
    if (year && year.curriculum) {
      const fetchedLevels = await fetchLevelsForCurriculum(year.curriculum);

      // Pre-select the current level
      const currentLevel = fetchedLevels.find(l => l.name === classroom.level_name);
      if (currentLevel) {
        setSelectedLevel(currentLevel.id);
      }
    }

    // Pre-select the current stream
    const currentStream = fetchedStreams.find(s => s.name === classroom.stream_name);
    if (currentStream) {
      setSelectedStream(currentStream.id);
    }

    // Pre-select the current teacher (if assigned)
    // Note: We need to add class_teacher_id to the Classroom interface
    // For now, we'll set it to null and the user can select a teacher
    setSelectedTeacher(null);

    // Now open the modal with everything ready
    setShowUpdateModal(true);
  };

  const handleYearChange = async (yearId: number) => {
    setSelectedYear(yearId);
    setSelectedLevel(null);
    setLevels([]);

    const year = academicYears.find(y => y.id === yearId);
    if (year && year.curriculum) {
      await fetchLevelsForCurriculum(year.curriculum);
    }
  };

  const handleUpdateClassroom = async () => {
    if (!selectedYear || !selectedLevel || !selectedStream) {
      toast.error('Please select academic year, level, and stream');
      return;
    }

    setUpdating(true);

    try {
      const payload: any = {
        academic_year: selectedYear,
        curriculum_level: selectedLevel,
        stream: selectedStream
      };

      // Add teacher if selected (can be null to unassign)
      if (selectedTeacher !== null) {
        payload.class_teacher = selectedTeacher;
      }

      const response = await api.patch(`/api/school/academics/classrooms/${classroomId}/`, payload);

      toast.success('Classroom updated successfully');
      closeUpdateModal();
      fetchClassroom(); // Refresh classroom data
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || 'Failed to update classroom';
      toast.error(errorMessage);
    } finally {
      setUpdating(false);
    }
  };

  const closeUpdateModal = () => {
    setShowUpdateModal(false);
    setSelectedYear(null);
    setSelectedLevel(null);
    setSelectedStream(null);
    setSelectedTeacher(null);
    setLevels([]);
  };

  const filteredStudents = students.filter(student => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      student.full_name.toLowerCase().includes(query) ||
      student.admission_number.toLowerCase().includes(query)
    );
  });

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      active: 'bg-green-100 text-green-700',
      inactive: 'bg-gray-100 text-gray-700',
      suspended: 'bg-red-100 text-red-700',
      graduated: 'bg-blue-100 text-blue-700',
      transferred: 'bg-yellow-100 text-yellow-700',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  const handleSmsClick = () => {
    toast.info('SMS feature coming soon!');
  };

  const convertToCSV = (data: string[][]): string => {
    return data.map(row =>
      row.map(cell => {
        // Escape quotes and wrap in quotes if contains comma, newline, or quote
        const cellStr = String(cell || '');
        if (cellStr.includes(',') || cellStr.includes('\n') || cellStr.includes('"')) {
          return `"${cellStr.replace(/"/g, '""')}"`;
        }
        return cellStr;
      }).join(',')
    ).join('\n');
  };

  const downloadCSV = (csvContent: string, filename: string) => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadStudents = async () => {
    setShowActionsMenu(false);

    try {
      // Use the students we already have loaded
      if (students.length === 0) {
        toast.error('No students to download');
        return;
      }

      const headers = [
        'Admission Number',
        'Name',
        'Gender',
        'Mode of Learning',
        'Country',
        'Religion',
        'Date of Birth',
        'Unique Personal Identification',
        'Status',
        'Classroom'
      ];

      const rows = students.map(student => [
        student.admission_number,
        student.full_name,
        student.gender,
        student.mode_of_learning,
        student.country || '',
        student.religion || '',
        student.date_of_birth || '',
        student.unique_personal_identification || '',
        student.status,
        classroom?.name || ''
      ]);

      const csvData = [headers, ...rows];
      const csvContent = convertToCSV(csvData);
      const filename = `${classroom?.name || 'classroom'}_students_${new Date().toISOString().split('T')[0]}.csv`;

      downloadCSV(csvContent, filename);
      toast.success(`Downloaded ${students.length} student${students.length !== 1 ? 's' : ''}`);
    } catch (error) {
      toast.error('Failed to download students');
    }
  };

  const handleDownloadStudentsWithContacts = async () => {
    setShowActionsMenu(false);

    try {
      // Fetch students with parent contacts
      const params = new URLSearchParams();
      params.append('classroom', classroomId);
      params.append('include_parents', 'true');

      const data = await api.get<{ students: StudentWithContacts[]; count: number }>(
        `/api/school/students?${params.toString()}`
      );

      if (data.students.length === 0) {
        toast.error('No students to download');
        return;
      }

      const headers = [
        'Admission Number',
        'Name',
        'Gender',
        'Mode of Learning',
        'Country',
        'Religion',
        'Date of Birth',
        'Unique Personal Identification',
        'Classroom',
        'Status',
        'Parent1 Name',
        'Parent1 Phone',
        'Parent1 Email',
        'Parent2 Name',
        'Parent2 Phone',
        'Parent2 Email'
      ];

      const rows = data.students.map(student => [
        student.admission_number,
        student.full_name,
        student.gender,
        student.mode_of_learning,
        student.country || '',
        student.religion || '',
        student.date_of_birth || '',
        student.unique_personal_identification || '',
        classroom?.name || '',
        student.status,
        student.parent1_name || '',
        student.parent1_phone || '',
        student.parent1_email || '',
        student.parent2_name || '',
        student.parent2_phone || '',
        student.parent2_email || ''
      ]);

      const csvData = [headers, ...rows];
      const csvContent = convertToCSV(csvData);
      const filename = `${classroom?.name || 'classroom'}_students_with_contacts_${new Date().toISOString().split('T')[0]}.csv`;

      downloadCSV(csvContent, filename);
      toast.success(`Downloaded ${data.students.length} student${data.students.length !== 1 ? 's' : ''} with parent contacts`);
    } catch (error) {
      toast.error('Failed to download students with contacts');
    }
  };

  const handleDelete = async () => {
    setShowActionsMenu(false);

    const confirmed = await confirm({
      title: 'Delete Classroom',
      message: `Are you sure you want to delete ${classroom?.name}? This will deactivate the classroom.`,
      confirmText: 'Delete',
      variant: 'danger',
    });
    if (!confirmed) return;

    try {
      await api.delete(`/api/school/academics/classrooms/${classroomId}/`);
      toast.success('Classroom deleted successfully');
      router.push('/school/academics/classrooms');
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || 'Failed to delete classroom';
      toast.error(errorMessage);
    }
  };

  const toggleSelectAll = () => {
    const filteredIds = filteredStudents.map(s => s.id);
    const allFilteredSelected = filteredIds.every(id => selectedStudents.includes(id));

    if (allFilteredSelected && filteredIds.length > 0) {
      // Unselect only the filtered students, keep others selected
      setSelectedStudents(prev => prev.filter(id => !filteredIds.includes(id)));
    } else {
      // Add all filtered students to selection (preserve existing selections)
      setSelectedStudents(prev => {
        const newSelection = new Set([...prev, ...filteredIds]);
        return Array.from(newSelection);
      });
    }
  };

  const toggleSelectStudent = (studentId: number) => {
    setSelectedStudents(prev =>
      prev.includes(studentId)
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  const fetchClassroomsForAllocation = async () => {
    try {
      const data = await api.get<{ classes: ClassroomOption[] }>('/api/school/academics/classrooms/');
      // Filter out current classroom
      const filtered = data.classes.filter(c => c.id !== parseInt(classroomId));
      setClassrooms(filtered);
    } catch (error) {
      toast.error('Failed to load classrooms');
    }
  };

  const fetchAllClassrooms = async () => {
    try {
      const data = await api.get<{ classes: ClassroomOption[] }>('/api/school/academics/classrooms/?all_branches=true');
      // Filter out current classroom
      const filtered = data.classes.filter(c => c.id !== parseInt(classroomId));
      setAllClassrooms(filtered);
    } catch (error) {
      toast.error('Failed to load classrooms');
    }
  };

  const fetchSubjectsForCurriculum = async () => {
    try {
      if (!classroom) return;
      // Fetch subjects from the curriculum that the classroom belongs to
      const data = await api.get<{ subjects: Subject[] }>(`/api/school/academics/curricula/${classroom.curriculum}/subjects/`);
      setSubjects(data.subjects);
    } catch (error) {
      toast.error('Failed to load subjects');
    }
  };

  const handleRemoveFromClassroom = async () => {
    setShowBatchActionsMenu(false);

    if (selectedStudents.length === 0) {
      toast.error('No students selected');
      return;
    }

    // Using toast.promise for confirmation-style UX
    toast.promise(
      api.post(`/api/school/academics/classrooms/${classroomId}/remove-students/`, {
        student_ids: selectedStudents
      }),
      {
        loading: `Removing ${selectedStudents.length} student${selectedStudents.length !== 1 ? 's' : ''}...`,
        success: () => {
          setSelectedStudents([]);
          fetchStudents(); // Refresh the list
          fetchClassroom(); // Refresh classroom stats
          return `Removed ${selectedStudents.length} student${selectedStudents.length !== 1 ? 's' : ''} from classroom`;
        },
        error: (error: any) => {
          return error?.response?.data?.error || 'Failed to remove students';
        }
      }
    );
  };

  const handleAllocateClassroomClick = async () => {
    setShowBatchActionsMenu(false);

    if (selectedStudents.length === 0) {
      toast.error('No students selected');
      return;
    }

    await fetchClassroomsForAllocation();
    setShowAllocateModal(true);
  };

  const handleAllocateClassroom = async () => {
    if (!selectedClassroomId) {
      toast.error('Please select a classroom');
      return;
    }

    setProcessingBatchAction(true);

    try {
      await api.post(`/api/school/academics/classrooms/${selectedClassroomId}/allocate-students/`, {
        student_ids: selectedStudents,
        set_as_current: setAsCurrentClassroom
      });

      toast.success(`Allocated ${selectedStudents.length} student${selectedStudents.length !== 1 ? 's' : ''} to classroom`);
      setShowAllocateModal(false);
      setSelectedClassroomId(null);
      setSetAsCurrentClassroom(false);
      setClassroomSearchQuery('');
      setSelectedStudents([]);

      // Refresh data to show updated lists and stats
      fetchStudents();
      fetchClassroom();
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || 'Failed to allocate students';
      toast.error(errorMessage);
    } finally {
      setProcessingBatchAction(false);
    }
  };

  const handleCrossBranchClick = async () => {
    setShowBatchActionsMenu(false);

    if (selectedStudents.length === 0) {
      toast.error('No students selected');
      return;
    }

    await fetchAllClassrooms();
    setShowCrossBranchModal(true);
  };

  const handleCrossBranchAssign = async () => {
    if (!selectedClassroomId) {
      toast.error('Please select a classroom');
      return;
    }

    setProcessingBatchAction(true);

    try {
      await api.post(`/api/school/academics/classrooms/${selectedClassroomId}/assign-cross-branch/`, {
        student_ids: selectedStudents
      });

      toast.success(`Assigned ${selectedStudents.length} student${selectedStudents.length !== 1 ? 's' : ''} across branch`);
      setShowCrossBranchModal(false);
      setSelectedClassroomId(null);
      setCrossBranchSearchQuery('');
      setSelectedStudents([]);

      // Refresh data to show updated lists and stats
      fetchStudents();
      fetchClassroom();
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || 'Failed to assign students';
      toast.error(errorMessage);
    } finally {
      setProcessingBatchAction(false);
    }
  };

  const handleSubjectsClick = async () => {
    setShowBatchActionsMenu(false);

    if (selectedStudents.length === 0) {
      toast.error('No students selected');
      return;
    }

    await fetchSubjectsForCurriculum();
    setShowSubjectsModal(true);
  };

  const toggleSubject = (subjectId: number) => {
    setSelectedSubjects(prev =>
      prev.includes(subjectId)
        ? prev.filter(id => id !== subjectId)
        : [...prev, subjectId]
    );
  };

  const handleSubjectsAction = async () => {
    if (selectedSubjects.length === 0) {
      toast.error('Please select at least one subject');
      return;
    }

    setProcessingBatchAction(true);

    try {
      const endpoint = subjectAction === 'add' ? 'add-subjects' : 'remove-subjects';
      await api.post(`/api/school/academics/classrooms/${classroomId}/${endpoint}/`, {
        student_ids: selectedStudents,
        subject_ids: selectedSubjects
      });

      toast.success(`${subjectAction === 'add' ? 'Added' : 'Removed'} subjects for ${selectedStudents.length} student${selectedStudents.length !== 1 ? 's' : ''}`);
      setShowSubjectsModal(false);
      setSelectedSubjects([]);
      setSubjectSearchQuery('');
      setSubjectAction('add');
      setSelectedStudents([]);

      // Refresh data to show updated lists
      fetchStudents();
      fetchClassroom();
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || `Failed to ${subjectAction} subjects`;
      toast.error(errorMessage);
    } finally {
      setProcessingBatchAction(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading classroom...</p>
        </div>
      </div>
    );
  }

  if (!classroom) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 mb-4">Classroom not found</p>
        <Button onClick={() => router.back()}>Go Back</Button>
      </div>
    );
  }

  const maleCount = students.filter(s => s.gender === 'male').length;
  const femaleCount = students.filter(s => s.gender === 'female').length;
  const filteredIds = filteredStudents.map(s => s.id);
  const allFilteredSelected = filteredIds.length > 0 && filteredIds.every(id => selectedStudents.includes(id));
  const someFilteredSelected = filteredIds.some(id => selectedStudents.includes(id));

  return (
    <>
    <A4Container>
      <div className="space-y-6">
        {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => router.push('/school/academics/classrooms')}
        className="text-gray-700 hover:text-gray-900 px-0"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Classrooms
      </Button>

      {/* Header */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-5">
        <div className="flex flex-col gap-4">
          {/* Top row - Classroom info and stats */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Left side - Classroom info */}
            <div className="flex items-center gap-4 min-w-0">
              <div className="p-3 rounded-lg flex-shrink-0" style={{ backgroundColor: '#D0E76A' }}>
                <Users className="w-7 h-7 text-gray-800" />
              </div>
              <div className="min-w-0">
                <h1 className="text-xl font-bold text-gray-900 truncate">{classroom.name}</h1>
                <p className="text-sm text-gray-600 mt-1">
                  {classroom.total_students_count} student{classroom.total_students_count !== 1 ? 's' : ''} • Active: {classroom.active_students_count}
                </p>
              </div>
            </div>

            {/* Stats */}
            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-blue-600" />
                <div>
                  <p className="text-xs text-gray-600">Male</p>
                  <p className="text-lg font-bold text-blue-600">{maleCount}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-pink-600" />
                <div>
                  <p className="text-xs text-gray-600">Female</p>
                  <p className="text-lg font-bold text-pink-600">{femaleCount}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Hash className="w-4 h-4 text-gray-600" />
                <div>
                  <p className="text-xs text-gray-600">ID</p>
                  <p className="text-sm font-bold text-gray-900 font-mono">{classroom.code}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Building className="w-4 h-4 text-gray-600" />
                <div>
                  <p className="text-xs text-gray-600">Branch</p>
                  <p className="text-sm font-semibold text-gray-900">{classroom.branch_name}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom row - Action buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
            {/* Batch Actions - only show when students are selected */}
            {selectedStudents.length > 0 && (
              <div className="relative" ref={batchActionsMenuRef}>
                <button
                  onClick={() => setShowBatchActionsMenu(!showBatchActionsMenu)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-colors text-sm"
                >
                  <Zap className="w-4 h-4" />
                  <span className="hidden sm:inline">Batch Action</span> ({selectedStudents.length})
                  <ChevronDown className="w-4 h-4" />
                </button>

                {showBatchActionsMenu && (
                  <div className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                    <div className="p-2">
                      <button
                        onClick={handleSubjectsClick}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left"
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>Add/Remove Subjects</span>
                      </button>
                      <button
                        onClick={handleAllocateClassroomClick}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Allocate Classroom</span>
                      </button>
                      <button
                        onClick={handleRemoveFromClassroom}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left"
                      >
                        <UserMinus className="w-4 h-4" />
                        <span>Remove from Classroom</span>
                      </button>
                      <button
                        onClick={handleCrossBranchClick}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left"
                      >
                        <GitBranch className="w-4 h-4" />
                        <span>Assign Across Branch</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Spacer to push other buttons to the right */}
            <div className="flex-1" />

            {/* SMS Button */}
            <button
              onClick={handleSmsClick}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-100 text-gray-700 font-medium hover:bg-gray-200 transition-colors text-sm"
            >
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">SMS</span>
            </button>

            {/* Actions Dropdown */}
            <div className="relative" ref={actionsMenuRef}>
              <button
                onClick={() => setShowActionsMenu(!showActionsMenu)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity text-sm"
                style={{ backgroundColor: '#1E293B' }}
              >
                Actions
                <ChevronDown className="w-4 h-4" />
              </button>

              {showActionsMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                  <div className="p-2">
                    <button
                      onClick={handleDownloadStudents}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download Students</span>
                    </button>
                    <button
                      onClick={handleDownloadStudentsWithContacts}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Download with Contacts</span>
                    </button>
                    <button
                      onClick={handleUpdateClick}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left"
                    >
                      <Edit className="w-4 h-4" />
                      <span>Update</span>
                    </button>
                    <button
                      onClick={handleDelete}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors text-left text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete Classroom</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
        {/* Left side - Students List */}
        <div className="xl:col-span-2">
          <div className="bg-white rounded-lg border border-gray-200">
            {/* Search */}
            <div className="p-5 border-b border-gray-200">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search students by name or admission number..."
                  className="pl-10"
                />
              </div>
            </div>

            {/* Students Table */}
            <div className="overflow-x-auto">
              {studentsLoading ? (
                <div className="text-center py-12">
                  <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                  <p className="text-gray-600 text-sm">Loading students...</p>
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="text-center py-12">
                  <UserCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600 mb-2">
                    {searchQuery ? 'No students match your search' : 'No students in this classroom yet'}
                  </p>
                </div>
              ) : (
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left">
                        <input
                          type="checkbox"
                          checked={allFilteredSelected}
                          ref={(el) => {
                            if (el) {
                              el.indeterminate = someFilteredSelected && !allFilteredSelected;
                            }
                          }}
                          onChange={toggleSelectAll}
                          className="w-4 h-4 rounded border-gray-300 text-school-primary-navy focus:ring-school-primary-navy"
                        />
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Adm. #
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Gender
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Mode
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredStudents.map((student) => (
                      <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedStudents.includes(student.id)}
                            onChange={() => toggleSelectStudent(student.id)}
                            className="w-4 h-4 rounded border-gray-300 text-school-primary-navy focus:ring-school-primary-navy"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0">
                              {student.profile_picture ? (
                                <img
                                  src={student.profile_picture}
                                  alt={student.full_name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <User className="w-5 h-5 text-gray-500" />
                              )}
                            </div>
                            <p className="text-sm font-medium text-gray-900">{student.full_name}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-gray-900 font-mono">{student.admission_number}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-gray-900 capitalize">{student.gender}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-gray-900 capitalize">{student.mode_of_learning}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 text-xs font-medium rounded ${getStatusColor(student.status)}`}>
                            {student.status.charAt(0).toUpperCase() + student.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => router.push(`/school/students/${student.id}`)}
                            className="inline-flex items-center gap-1 text-sm font-medium hover:underline"
                            style={{ color: '#1E293B' }}
                          >
                            <Eye className="w-4 h-4" />
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Right side - Teacher & Activity */}
        <div className="space-y-4">
          {/* Assigned Teachers/Staff */}
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Assigned Teachers / Staff</h3>
            {classroom.teacher_name ? (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                  <User className="w-5 h-5 text-gray-500" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{classroom.teacher_name}</p>
                  <p className="text-xs text-gray-500">Class Teacher</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500">No teacher assigned</p>
            )}
          </div>

          {/* Activity */}
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Activity</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-full flex-shrink-0" style={{ backgroundColor: '#D0E76A' }}>
                  <ThumbsUp className="w-4 h-4 text-gray-800" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">
                    Created {new Date(classroom.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}, {new Date(classroom.created_at).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true
                    })}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-full flex-shrink-0" style={{ backgroundColor: '#E0F2FE' }}>
                  <Edit className="w-4 h-4" style={{ color: '#1E293B' }} />
                </div>
                <div>
                  <p className="text-xs text-gray-500">
                    Updated {new Date(classroom.updated_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}, {new Date(classroom.updated_at).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true
                    })}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </A4Container>

    {/* Modals */}
    {showUpdateModal && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          onClick={closeUpdateModal}
        ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-[90vw] sm:max-w-md md:max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Update Classroom</h2>
              <button
                type="button"
                onClick={closeUpdateModal}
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
                    Curriculum Level <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    options={levels.map(level => ({
                      value: level.id.toString(),
                      label: level.name,
                      description: level.abbreviation
                    }))}
                    selected={selectedLevel?.toString() || ''}
                    onChange={(value) => setSelectedLevel(Number(value))}
                    placeholder="Select curriculum level"
                    searchPlaceholder="Search levels..."
                  />
                </div>
              )}

              {/* Streams */}
              {streams.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Stream <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    options={streams.map(stream => ({
                      value: stream.id.toString(),
                      label: stream.name,
                      description: stream.abbreviation
                    }))}
                    selected={selectedStream?.toString() || ''}
                    onChange={(value) => setSelectedStream(Number(value))}
                    placeholder="Select stream"
                    searchPlaceholder="Search streams..."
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
                    Select a teacher to assign to this classroom
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={closeUpdateModal}
                className="px-4 py-2 text-sm text-gray-700 font-medium hover:bg-gray-200 rounded-lg transition-colors"
                disabled={updating}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpdateClassroom}
                disabled={updating || !selectedYear || !selectedLevel || !selectedStream}
                className="px-4 py-2 text-sm rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {updating ? 'Updating...' : 'Update'}
              </button>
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
            {/* Header */}
            <div
              className="px-5 py-4 flex items-center justify-between flex-shrink-0"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-lg font-semibold text-gray-900">Allocate Classroom</h2>
              <button
                type="button"
                onClick={() => setShowAllocateModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6" style={{ minHeight: '300px' }}>
              {/* Classroom Select */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Classroom <span className="text-red-500">*</span>
                </label>
                <SearchableSelect
                  options={classrooms.map(c => ({
                    value: c.id,
                    label: `${c.name} (${c.code}) - ${c.academic_year_name}`
                  }))}
                  value={selectedClassroomId || ''}
                  onChange={(value) => setSelectedClassroomId(value as number)}
                  placeholder="Search and select classroom..."
                />
              </div>

              {/* Set as Current Classroom Checkbox */}
              <div className="flex items-start gap-3">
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
                    If checked, students will be moved to this classroom. Otherwise, they will be allocated for promotion while remaining in their current classroom.
                  </p>
                </label>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAllocateModal(false)}
                className="px-5 py-2.5 text-gray-700 font-medium hover:bg-gray-200 rounded-lg transition-colors"
                disabled={processingBatchAction}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAllocateClassroom}
                disabled={processingBatchAction || !selectedClassroomId}
                className="px-5 py-2.5 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {processingBatchAction ? 'Processing...' : 'Allocate Students'}
              </button>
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
            {/* Header */}
            <div
              className="px-5 py-4 flex items-center justify-between flex-shrink-0"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-lg font-semibold text-gray-900">Cross-Branch Assign</h2>
              <button
                type="button"
                onClick={() => setShowCrossBranchModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6" style={{ minHeight: '300px' }}>
              {/* Classroom Select */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Classroom <span className="text-red-500">*</span>
                </label>
                <SearchableSelect
                  options={allClassrooms.map(c => ({
                    value: c.id,
                    label: `${c.name} (${c.code}) - ${c.branch_name} - ${c.academic_year_name}`
                  }))}
                  value={selectedClassroomId || ''}
                  onChange={(value) => setSelectedClassroomId(value as number)}
                  placeholder="Search classrooms across all branches..."
                />
                <p className="text-xs text-gray-500 mt-2">
                  Select a classroom from any branch to assign students
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCrossBranchModal(false)}
                className="px-5 py-2.5 text-gray-700 font-medium hover:bg-gray-200 rounded-lg transition-colors"
                disabled={processingBatchAction}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCrossBranchAssign}
                disabled={processingBatchAction || !selectedClassroomId}
                className="px-5 py-2.5 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {processingBatchAction ? 'Processing...' : 'Set as Current Classroom'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subjects Modal */}
      {showSubjectsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowSubjectsModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-xl overflow-hidden flex flex-col" style={{ maxHeight: '90vh' }}>
            {/* Header */}
            <div
              className="px-5 py-4 flex items-center justify-between flex-shrink-0"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-lg font-semibold text-gray-900">Subjects</h2>
              <button
                type="button"
                onClick={() => setShowSubjectsModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4" style={{ minHeight: '350px' }}>
              {/* Action Selector */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Action <span className="text-red-500">*</span>
                </label>
                <select
                  value={subjectAction}
                  onChange={(e) => setSubjectAction(e.target.value as 'add' | 'remove')}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
                >
                  <option value="add">Add Subjects</option>
                  <option value="remove">Remove Subjects</option>
                </select>
              </div>

              {/* Subjects Multi-Select */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Subjects <span className="text-red-500">*</span>
                </label>
                <SearchableMultiSelect
                  options={subjects.map(s => ({
                    value: s.id,
                    label: `${s.name} (${s.code})${s.is_compulsory ? ' - Compulsory' : ''}`
                  }))}
                  value={selectedSubjects}
                  onChange={(values) => setSelectedSubjects(values as number[])}
                  placeholder="Search and select subjects..."
                />
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowSubjectsModal(false)}
                className="px-5 py-2.5 text-gray-700 font-medium hover:bg-gray-200 rounded-lg transition-colors"
                disabled={processingBatchAction}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubjectsAction}
                disabled={processingBatchAction || selectedSubjects.length === 0}
                className="px-5 py-2.5 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {processingBatchAction ? 'Processing...' : `${subjectAction === 'add' ? 'Add' : 'Remove'} Subjects`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
