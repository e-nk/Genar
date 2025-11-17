'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Users,
  Search,
  LayoutGrid,
  List as ListIcon,
  X,
  GraduationCap,
  ChevronRight,
  MessageSquare,
  Filter,
  ChevronDown,
  ArrowUpCircle,
  Check,
  Eye,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';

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

type ViewMode = 'grid-3' | 'grid-4' | 'list';

const VIEW_MODE_KEY = 'classrooms_view_mode';

export default function ClassroomsPage() {
  const router = useRouter();
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [filterYearId, setFilterYearId] = useState<number | null>(null);

  // Modals state
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPromoteModal, setShowPromoteModal] = useState(false);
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

  // Filter modal temp state
  const [tempFilterYearId, setTempFilterYearId] = useState<number | null>(null);

  useEffect(() => {
    // Load saved view mode
    const saved = localStorage.getItem(VIEW_MODE_KEY) as ViewMode;
    if (saved) setViewMode(saved);

    fetchClassrooms();
    fetchAcademicYears();
  }, []);

  const fetchClassrooms = async () => {
    try {
      const data = await api.get<{ classes: Classroom[] }>('/api/school/academics/classrooms/');
      setClassrooms(data.classes);
    } catch (error) {
      toast.error('Failed to load classrooms');
    } finally {
      setLoading(false);
    }
  };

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
    setShowActionsMenu(false);
    setShowCreateModal(true);
    await Promise.all([fetchStreams(), fetchEmployees()]);
  };

  const handlePromoteStudentsClick = () => {
    setShowActionsMenu(false);
    setShowPromoteModal(true);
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
    toast.info('SMS feature coming soon!');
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

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem(VIEW_MODE_KEY, mode);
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

  const getGridClass = () => {
    switch (viewMode) {
      case 'grid-3':
        return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4';
      case 'grid-4':
        return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3';
      case 'list':
        return 'flex flex-col gap-3';
      default:
        return 'flex flex-col gap-3';
    }
  };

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

            {/* Actions Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowActionsMenu(!showActionsMenu)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
                style={{ backgroundColor: '#1E293B' }}
              >
                Actions
                <ChevronDown className="w-4 h-4" />
              </button>

              {showActionsMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                  <div className="p-2">
                    <button
                      onClick={handleAddClassroomClick}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Classroom</span>
                    </button>
                    <button
                      onClick={handlePromoteStudentsClick}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left whitespace-nowrap"
                    >
                      <ArrowUpCircle className="w-4 h-4" />
                      <span>Promote All Students</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Search & View Controls */}
        <div className="flex items-center gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search classrooms by name, code, curriculum, level, or stream..."
              className="pl-10"
            />
          </div>

          {/* View Mode Buttons */}
          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-lg p-1">
            <button
              onClick={() => handleViewModeChange('grid-3')}
              className={`p-2 rounded transition-colors ${
                viewMode === 'grid-3'
                  ? 'text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
              style={viewMode === 'grid-3' ? { backgroundColor: '#1E293B' } : {}}
              title="3 Column Grid"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleViewModeChange('grid-4')}
              className={`p-2 rounded transition-colors ${
                viewMode === 'grid-4'
                  ? 'text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
              style={viewMode === 'grid-4' ? { backgroundColor: '#1E293B' } : {}}
              title="4 Column Grid"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
              </svg>
            </button>
            <button
              onClick={() => handleViewModeChange('list')}
              className={`p-2 rounded transition-colors ${
                viewMode === 'list'
                  ? 'text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
              style={viewMode === 'list' ? { backgroundColor: '#1E293B' } : {}}
              title="List View"
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>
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
        ) : viewMode === 'list' ? (
          /* Table View */
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Active
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Total
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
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
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="p-2 rounded-lg flex-shrink-0"
                          style={{ backgroundColor: '#D0E76A' }}
                        >
                          <GraduationCap className="w-4 h-4 text-gray-800" />
                        </div>
                        <p className="font-medium text-gray-900">{classroom.name}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700 font-mono">
                      {classroom.code}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {classroom.active_students_count}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {classroom.total_students_count}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => router.push(`/school/academics/classrooms/${classroom.id}`)}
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
          </div>
        ) : (
          /* Grid View */
          <div className={getGridClass()}>
            {filteredClassrooms.map((classroom) => (
              <div
                key={classroom.id}
                onClick={() => router.push(`/school/academics/classrooms/${classroom.id}`)}
                className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="flex items-start justify-between mb-3">
                  <div
                    className="p-2.5 rounded-lg"
                    style={{ backgroundColor: '#D0E76A' }}
                  >
                    <GraduationCap className="w-5 h-5 text-gray-800" />
                  </div>
                </div>

                <h3 className="font-semibold text-gray-900 mb-1">{classroom.name}</h3>
                <p className="text-xs text-gray-600 mb-3">{classroom.code}</p>

                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Users className="w-4 h-4" />
                  <span>{classroom.active_students_count} active / {classroom.total_students_count} total</span>
                </div>
              </div>
            ))}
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

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-lg font-semibold text-gray-900">Create Classrooms</h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Academic Year */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Academic Year <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedYear || ''}
                  onChange={(e) => handleYearChange(Number(e.target.value))}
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

              {/* Curriculum Levels */}
              {levels.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Curriculum Levels <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {levels.map(level => {
                      const isSelected = selectedLevels.includes(level.id);
                      return (
                        <button
                          key={level.id}
                          type="button"
                          onClick={() => toggleLevel(level.id)}
                          className={`relative px-4 py-3 rounded-lg border-2 text-left transition-all ${
                            isSelected
                              ? 'border-green-500 bg-green-50'
                              : 'border-gray-200 bg-white hover:border-gray-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className={`font-medium ${isSelected ? 'text-gray-900' : 'text-gray-700'}`}>
                              {level.name}
                            </span>
                            {isSelected && (
                              <div className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center" style={{ backgroundColor: '#D0E76A' }}>
                                <Check className="w-3 h-3 text-gray-900" />
                              </div>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-1">{level.abbreviation}</p>
                        </button>
                      );
                    })}
                  </div>
                  {selectedLevels.length > 0 && (
                    <p className="text-sm text-gray-600 mt-2">
                      Selected: {levels.filter(l => selectedLevels.includes(l.id)).map(l => l.name).join(', ')}
                    </p>
                  )}
                </div>
              )}

              {/* Streams */}
              {streams.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Streams <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-4 gap-3">
                    {streams.map(stream => {
                      const isSelected = selectedStreams.includes(stream.id);
                      return (
                        <button
                          key={stream.id}
                          type="button"
                          onClick={() => toggleStream(stream.id)}
                          className={`relative px-4 py-3 rounded-lg border-2 text-center transition-all ${
                            isSelected
                              ? 'border-green-500 bg-green-50'
                              : 'border-gray-200 bg-white hover:border-gray-300'
                          }`}
                        >
                          <div className="flex flex-col items-center gap-1">
                            <span className={`font-semibold text-lg ${isSelected ? 'text-gray-900' : 'text-gray-700'}`}>
                              {stream.name}
                            </span>
                            {isSelected && (
                              <div className="w-4 h-4 rounded-full flex items-center justify-center" style={{ backgroundColor: '#D0E76A' }}>
                                <Check className="w-2.5 h-2.5 text-gray-900" />
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {selectedStreams.length > 0 && (
                    <p className="text-sm text-gray-600 mt-2">
                      Selected: {streams.filter(s => selectedStreams.includes(s.id)).map(s => s.name).join(', ')}
                    </p>
                  )}
                </div>
              )}

              {/* Assign Teacher */}
              {employees.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Assign Teacher (Optional)
                  </label>
                  <select
                    value={selectedTeacher || ''}
                    onChange={(e) => setSelectedTeacher(e.target.value ? Number(e.target.value) : null)}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
                  >
                    <option value="">No teacher assigned</option>
                    {employees.map(employee => (
                      <option key={employee.id} value={employee.id}>
                        {employee.full_name} - {employee.job_title}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    {combinationsCount > 1
                      ? 'This teacher will be assigned to all created classrooms'
                      : 'Select a teacher for this classroom'}
                  </p>
                </div>
              )}

              {/* Summary */}
              {combinationsCount > 0 && (
                <div className="p-4 rounded-lg border-2 border-gray-200 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-700">
                        <span className="text-2xl font-bold text-gray-900">{combinationsCount}</span> classroom{combinationsCount !== 1 ? 's' : ''} will be created
                      </p>
                      <p className="text-xs text-gray-600 mt-1">
                        {selectedLevels.length} level{selectedLevels.length !== 1 ? 's' : ''} × {selectedStreams.length} stream{selectedStreams.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-5 py-2.5 text-gray-700 font-medium hover:bg-gray-200 rounded-lg transition-colors"
                disabled={creating}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateClassrooms}
                disabled={creating || !selectedYear || selectedLevels.length === 0 || selectedStreams.length === 0}
                className="px-5 py-2.5 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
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
    </>
  );
}
