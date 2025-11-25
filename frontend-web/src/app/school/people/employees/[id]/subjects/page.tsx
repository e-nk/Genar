'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { User, BookOpen, Filter, Plus, Search, Trash2, X } from 'lucide-react';
import Image from 'next/image';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useConfirm } from '@/components/ui/confirm-dialog';

interface Employee {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  photo: string;
  job_title: string;
  email: string;
  phone: string;
  roles: Array<{
    id: number;
    role_name: string;
    branch_name: string;
  }>;
}

interface StaffSubject {
  id: number;
  subject: number;
  subject_name: string;
  subject_code: string;
  subject_abbreviation: string;
  classroom: number;
  classroom_name: string;
  classroom_code: string;
  academic_year: number;
  academic_year_name: string;
  assigned_at: string;
}

interface Subject {
  id: number;
  name: string;
  code: string;
  abbreviation: string;
}

interface Classroom {
  id: number;
  name: string;
  code: string;
  curriculum: number;
}

interface AcademicYear {
  id: number;
  name: string;
  is_current: boolean;
  curriculum: number;
}

export default function EmployeeSubjectsPage() {
  const params = useParams();
  const router = useRouter();
  const employeeId = params.id as string;
  const confirm = useConfirm();

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [staffSubjects, setStaffSubjects] = useState<StaffSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Manage Subjects Modal State
  const [showManageModal, setShowManageModal] = useState(false);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [selectedAcademicYear, setSelectedAcademicYear] = useState('');
  const [action, setAction] = useState<'add' | 'remove' | ''>('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedClassrooms, setSelectedClassrooms] = useState<string[]>([]);
  const [subjectSearch, setSubjectSearch] = useState('');
  const [savingAssignment, setSavingAssignment] = useState(false);

  // Filter Modal State
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filterAcademicYear, setFilterAcademicYear] = useState('');
  const [currentYearFilter, setCurrentYearFilter] = useState<number | null>(null);

  useEffect(() => {
    fetchEmployeeData();
    fetchAcademicYears();
  }, [employeeId]);

  useEffect(() => {
    if (employee) {
      fetchStaffSubjects();
    }
  }, [employee, currentYearFilter]);

  // Fetch subjects when academic year changes
  useEffect(() => {
    if (selectedAcademicYear) {
      const year = academicYears.find(y => y.id.toString() === selectedAcademicYear);
      if (year && year.curriculum) {
        fetchSubjects(year.curriculum);
      }
    }
  }, [selectedAcademicYear]);

  const fetchEmployeeData = async () => {
    try {
      const data = await api.get<Employee>(`/api/school/employees/${employeeId}/`);
      setEmployee(data);
    } catch (error: any) {
      console.error('Error fetching employee:', error);
      toast.error(error.message || 'Failed to load employee');
    } finally {
      setLoading(false);
    }
  };

  const fetchAcademicYears = async () => {
    try {
      const data = await api.get<{ academic_years: AcademicYear[] }>('/api/school/academics/academic-years/');
      setAcademicYears(data.academic_years || []);

      // Set default to current year
      const current = data.academic_years?.find((year: AcademicYear) => year.is_current);
      if (current) {
        setSelectedAcademicYear(current.id.toString());
        setCurrentYearFilter(current.id);
      }
    } catch (error) {
      console.error('Error fetching academic years:', error);
    }
  };

  const fetchStaffSubjects = async () => {
    try {
      const url = currentYearFilter
        ? `/api/school/employees/${employeeId}/subjects/?academic_year=${currentYearFilter}`
        : `/api/school/employees/${employeeId}/subjects/`;

      const data = await api.get<{ subjects: StaffSubject[] }>(url);
      setStaffSubjects(data.subjects || []);
    } catch (error) {
      console.error('Error fetching staff subjects:', error);
    }
  };

  const fetchSubjects = async (curriculumId: number) => {
    try {
      const data = await api.get<{ subjects: Subject[] }>(`/api/school/academics/curricula/${curriculumId}/subjects/`);
      setSubjects(data.subjects || []);
    } catch (error) {
      console.error('Error fetching subjects:', error);
      toast.error('Failed to load subjects');
    }
  };

  const fetchClassrooms = async () => {
    try {
      const data = await api.get<{ classes: Classroom[] }>('/api/school/academics/classrooms/');
      setClassrooms(data.classes || []);
    } catch (error) {
      console.error('Error fetching classrooms:', error);
      toast.error('Failed to load classrooms');
    }
  };

  const handleOpenManageModal = () => {
    setShowManageModal(true);
    fetchClassrooms();
    // Subjects will be fetched when academic year is selected
  };

  const handleAcademicYearChange = (yearId: string) => {
    setSelectedAcademicYear(yearId);
    // Reset other fields when year changes
    setAction('');
    setSelectedSubject('');
    setSelectedClassrooms([]);
  };

  const handleClassroomToggle = (classroomId: string) => {
    setSelectedClassrooms(prev =>
      prev.includes(classroomId)
        ? prev.filter(id => id !== classroomId)
        : [...prev, classroomId]
    );
  };

  const handleSaveAssignment = async () => {
    if (!selectedAcademicYear) {
      toast.error('Please select an academic year');
      return;
    }
    if (!action) {
      toast.error('Please select an action');
      return;
    }
    if (!selectedSubject) {
      toast.error('Please select a subject');
      return;
    }
    if (action === 'add' && selectedClassrooms.length === 0) {
      toast.error('Please select at least one classroom');
      return;
    }

    setSavingAssignment(true);
    try {
      if (action === 'add') {
        await api.post(`/api/school/employees/${employeeId}/subjects/assign/`, {
          subject_id: parseInt(selectedSubject),
          classroom_ids: selectedClassrooms.map(id => parseInt(id)),
          academic_year_id: parseInt(selectedAcademicYear)
        });
        toast.success('Subject assigned successfully');
      } else {
        // For remove, find the assignment and delete it
        const assignmentToRemove = staffSubjects.find(
          s => s.subject.toString() === selectedSubject && s.academic_year.toString() === selectedAcademicYear
        );
        if (assignmentToRemove) {
          await api.delete(`/api/school/employees/${employeeId}/subjects/${assignmentToRemove.id}/`);
          toast.success('Subject removed successfully');
        } else {
          toast.error('Assignment not found');
          return;
        }
      }

      // Reset form
      setShowManageModal(false);
      setSelectedAcademicYear('');
      setAction('');
      setSelectedSubject('');
      setSelectedClassrooms([]);
      setSubjectSearch('');
      fetchStaffSubjects();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save assignment');
    } finally {
      setSavingAssignment(false);
    }
  };

  const handleRemoveSubject = async (assignmentId: number, subjectName: string) => {
    const confirmed = await confirm({
      title: 'Remove Subject',
      message: `Are you sure you want to remove ${subjectName}?`,
      confirmText: 'Remove',
      variant: 'warning',
    });
    if (!confirmed) return;

    try {
      await api.delete(`/api/school/employees/${employeeId}/subjects/${assignmentId}/`);
      toast.success('Subject removed successfully');
      fetchStaffSubjects();
    } catch (error: any) {
      toast.error(error.message || 'Failed to remove subject');
    }
  };

  const handleApplyFilter = () => {
    if (filterAcademicYear) {
      setCurrentYearFilter(parseInt(filterAcademicYear));
    } else {
      setCurrentYearFilter(null);
    }
    setShowFilterModal(false);
  };

  const filteredStaffSubjects = staffSubjects.filter(subject => {
    if (!searchQuery) return true;
    const searchLower = searchQuery.toLowerCase();
    return (
      subject.subject_name.toLowerCase().includes(searchLower) ||
      subject.subject_code.toLowerCase().includes(searchLower) ||
      subject.subject_abbreviation.toLowerCase().includes(searchLower) ||
      subject.classroom_name.toLowerCase().includes(searchLower)
    );
  });

  const filteredSubjects = subjects.filter(subject => {
    if (!subjectSearch) return true;
    const searchLower = subjectSearch.toLowerCase();
    return (
      subject.name.toLowerCase().includes(searchLower) ||
      subject.code.toLowerCase().includes(searchLower) ||
      subject.abbreviation.toLowerCase().includes(searchLower)
    );
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-red-500">Employee not found</div>
      </div>
    );
  }

  const primaryRole = employee.roles && employee.roles.length > 0
    ? employee.roles[0].role_name
    : 'Staff';

  const currentYear = academicYears.find(year => year.id === currentYearFilter);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header Section */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
        <div className="flex items-start justify-between">
          {/* Left: Employee Info */}
          <div className="flex items-start gap-4">
            {/* Profile Photo */}
            <div className="relative w-20 h-20 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
              {employee.photo ? (
                <Image
                  src={employee.photo}
                  alt={employee.full_name}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#D0E76A]">
                  <User className="w-10 h-10 text-gray-600" />
                </div>
              )}
            </div>

            {/* Employee Details */}
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {employee.full_name}
              </h1>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-sm text-gray-600">{primaryRole}</span>
                <span className="text-sm text-gray-400">•</span>
                <span className="text-sm text-gray-600">{employee.employee_id}</span>
              </div>
              {currentYear && (
                <div className="mt-2">
                  <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded">
                    {currentYear.name}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right: Action Buttons */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenManageModal}
              className="px-4 py-2 bg-[#D0E76A] text-gray-900 rounded-lg hover:bg-[#c5dc5f] transition-colors flex items-center gap-2 font-medium"
            >
              <Plus className="w-4 h-4" />
              Manage Subjects
            </button>
            <button
              onClick={() => setShowFilterModal(true)}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"
            >
              <Filter className="w-4 h-4" />
              Filter
            </button>
          </div>
        </div>
      </div>

      {/* Search and Stats */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <div className="flex items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search subjects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D0E76A] focus:border-transparent"
            />
          </div>
          <div className="text-sm text-gray-600">
            Total Subjects: <span className="font-semibold">{filteredStaffSubjects.length}</span>
          </div>
        </div>
      </div>

      {/* Subjects List */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        {filteredStaffSubjects.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">No subjects assigned yet</p>
            <p className="text-sm text-gray-400 mt-1">
              Click "Manage Subjects" to assign subjects to this staff member
            </p>
          </div>
        ) : (
          <div className="p-6 space-y-3">
            {filteredStaffSubjects.map((subject) => (
              <div
                key={subject.id}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-4 flex-1">
                  {/* Icon */}
                  <div className="w-10 h-10 rounded-full bg-[#D0E76A] flex items-center justify-center flex-shrink-0">
                    <BookOpen className="w-5 h-5 text-gray-700" />
                  </div>

                  {/* Subject Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900">
                        {subject.subject_abbreviation}
                      </span>
                      <span className="text-sm text-gray-600">-</span>
                      <span className="text-sm font-medium text-gray-900">
                        {subject.subject_name}
                      </span>
                    </div>
                  </div>

                  {/* Classroom */}
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">
                      {subject.classroom_name}
                    </span>
                  </div>

                  {/* Remove Button */}
                  <button
                    onClick={() => handleRemoveSubject(subject.id, subject.subject_name)}
                    className="px-3 py-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-1.5 text-sm font-medium"
                  >
                    <Trash2 className="w-4 h-4" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Manage Subjects Modal */}
      {showManageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !savingAssignment && setShowManageModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="px-5 py-4 flex items-center justify-between" style={{ backgroundColor: '#D0E76A' }}>
              <h2 className="text-lg font-semibold text-gray-900">Manage Subjects</h2>
              <button
                type="button"
                onClick={() => setShowManageModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
                disabled={savingAssignment}
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* Academic Year and Action - Side by Side */}
              <div className="grid grid-cols-2 gap-4">
                {/* Academic Year Selection */}
                <div>
                  <Label htmlFor="academic-year" className="block text-sm font-medium text-gray-700 mb-2">
                    Academic Year *
                  </Label>
                  <select
                    id="academic-year"
                    value={selectedAcademicYear}
                    onChange={(e) => handleAcademicYearChange(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  >
                    <option value="">Select Academic Year</option>
                    {academicYears.map((year) => (
                      <option key={year.id} value={year.id}>
                        {year.name} {year.is_current && '(Current)'}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Action Selection - Only appears when year is selected */}
                {selectedAcademicYear && (
                  <div>
                    <Label htmlFor="action" className="block text-sm font-medium text-gray-700 mb-2">
                      Action *
                    </Label>
                    <select
                      id="action"
                      value={action}
                      onChange={(e) => setAction(e.target.value as 'add' | 'remove' | '')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    >
                      <option value="">Select Action</option>
                      <option value="add">Add Subject</option>
                      <option value="remove">Remove Subject</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Subject Selection - Only appears when action is selected */}
              {selectedAcademicYear && action && (
                <div>
                  <Label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-2">
                    Subject *
                  </Label>
                  <div className="relative mb-2">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="text"
                      placeholder="Search subjects..."
                      value={subjectSearch}
                      onChange={(e) => setSubjectSearch(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    />
                  </div>
                  <select
                    id="subject"
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm max-h-48"
                    size={5}
                  >
                    <option value="">Select Subject</option>
                    {filteredSubjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.abbreviation} - {subject.name}
                      </option>
                    ))}
                  </select>
                  {subjects.length === 0 && selectedAcademicYear && (
                    <p className="text-sm text-gray-500 mt-1">No subjects available for this academic year</p>
                  )}
                </div>
              )}

              {/* Classroom Selection (only for add action) */}
              {action === 'add' && selectedSubject && (
                <div>
                  <Label className="block text-sm font-medium text-gray-700 mb-2">
                    Classrooms * (Select multiple)
                  </Label>
                  <div className="border border-gray-300 rounded-lg max-h-64 overflow-y-auto">
                    {classrooms.length === 0 ? (
                      <div className="p-4 text-center text-gray-500 text-sm">
                        No classrooms available
                      </div>
                    ) : (
                      <div className="divide-y">
                        {classrooms.map((classroom) => (
                          <label
                            key={classroom.id}
                            className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={selectedClassrooms.includes(classroom.id.toString())}
                              onChange={() => handleClassroomToggle(classroom.id.toString())}
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="text-sm text-gray-900">{classroom.name}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                  {selectedClassrooms.length > 0 && (
                    <div className="mt-2 text-sm text-gray-600">
                      {selectedClassrooms.length} classroom(s) selected
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setShowManageModal(false)}
                disabled={savingAssignment}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveAssignment}
                disabled={savingAssignment}
                className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
              >
                {savingAssignment ? 'Saving...' : 'Save Changes'}
              </Button>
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

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-4 flex items-center justify-between" style={{ backgroundColor: '#D0E76A' }}>
              <h2 className="text-lg font-semibold text-gray-900">Filter by Academic Year</h2>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              <Label htmlFor="filter-year" className="block text-sm font-medium text-gray-700 mb-2">
                Select Academic Year
              </Label>
              <select
                id="filter-year"
                value={filterAcademicYear}
                onChange={(e) => setFilterAcademicYear(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Years</option>
                {academicYears.map((year) => (
                  <option key={year.id} value={year.id}>
                    {year.name} {year.is_current && '(Current)'}
                  </option>
                ))}
              </select>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setShowFilterModal(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleApplyFilter}
                className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
              >
                Apply Filter
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
