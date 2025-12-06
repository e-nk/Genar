'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { NotebookPen, Plus, ChevronRight, Zap, ChevronDown, ChevronUp, X, Files, Check, Calendar as CalendarIcon } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Calendar } from '@/components/ui/calendar';

interface Assessment {
  id: number;
  academic_year_name: string;
  term_name: string;
  level_name: string;
  assessment_type_name: string;
  grading_preset_name: string;
  grading_option: string;
  decimal_points: number;
  start_date: string;
  end_date: string;
  show_ranking: boolean;
  is_combined: boolean;
  category: string;
  status: string;
  is_closed: boolean;
  mean_grade: string;
  created_at: string;
}

interface AcademicYear {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  curriculum: number | null;
  curriculum_name: string | null;
  curriculum_code: string | null;
}

interface Term {
  id: number;
  name: string;
  academic_year: number;
}

interface CurriculumLevel {
  id: number;
  name: string;
  abbreviation: string;
}

interface AssessmentType {
  id: number;
  name: string;
}

interface GradingPreset {
  id: number;
  name: string;
}

export default function AssessmentsPage() {
  const router = useRouter();
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Filter states
  const [assessmentTypeFilter, setAssessmentTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Selection state
  const [selectedAssessments, setSelectedAssessments] = useState<number[]>([]);

  // Batch update modal state
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchField, setBatchField] = useState('close_at');
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState({ hours: '00', minutes: '00' });
  const [showCalendarDropdown, setShowCalendarDropdown] = useState(false);
  const [batchUpdating, setBatchUpdating] = useState(false);

  // Form data
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [terms, setTerms] = useState<Term[]>([]);
  const [curriculumLevels, setCurriculumLevels] = useState<CurriculumLevel[]>([]);
  const [assessmentTypes, setAssessmentTypes] = useState<AssessmentType[]>([]);
  const [gradingPresets, setGradingPresets] = useState<GradingPreset[]>([]);

  const [formData, setFormData] = useState({
    academic_year: '',
    term: '',
    curriculum_level: '',
    assessment_type: '',
    grading_preset: '',
    grading_option: 'mean_scores',
    decimal_points: '0',
    start_date: '',
    end_date: '',
    show_ranking: false,
    is_combined: false,
  });

  useEffect(() => {
    fetchAssessments();
    fetchFormData();
  }, [assessmentTypeFilter, statusFilter]);

  const fetchAssessments = async () => {
    try {
      const params = new URLSearchParams();
      if (assessmentTypeFilter !== 'all') params.append('assessment_type', assessmentTypeFilter);
      if (statusFilter !== 'all') params.append('status', statusFilter);

      const data = await api.get<{ assessments: Assessment[]; total: number; page: number; page_size: number; has_more: boolean }>(`/api/school/academics/assessments/?${params.toString()}`);
      setAssessments(data.assessments || []);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load assessments');
    } finally {
      setLoading(false);
    }
  };

  const fetchFormData = async () => {
    try {
      // Only fetch academic years initially
      const yearsResponse = await api.get<{ academic_years: AcademicYear[] }>('/api/school/academics/academic-years/');
      setAcademicYears(yearsResponse.academic_years || []);
    } catch (error: any) {
      toast.error('Failed to load academic years');
    }
  };

  const handleAcademicYearChange = async (yearId: string) => {
    setFormData({
      ...formData,
      academic_year: yearId,
      term: '',
      curriculum_level: '',
      assessment_type: '',
      grading_preset: ''
    });

    // Clear dependent data
    setTerms([]);
    setCurriculumLevels([]);
    setAssessmentTypes([]);
    setGradingPresets([]);

    // Find the selected academic year to get its curriculum
    const selectedYear = academicYears.find(y => y.id === parseInt(yearId));
    if (!selectedYear || !selectedYear.curriculum) {
      toast.error('Selected academic year has no curriculum');
      return;
    }

    const curriculumId = selectedYear.curriculum;

    // Fetch all dependent data
    try {
      const [termsResponse, levelsResponse, typesResponse, presetsResponse] = await Promise.all([
        api.get<{ terms: Term[] }>(`/api/school/academics/academic-years/${yearId}/terms/`),
        api.get<{ levels: CurriculumLevel[] }>(`/api/school/academics/curricula/${curriculumId}/levels/`),
        api.get<{ assessment_types: AssessmentType[] }>(`/api/school/academics/curricula/${curriculumId}/assessment-types/`),
        api.get<{ grading_presets: GradingPreset[] }>(`/api/school/academics/curricula/${curriculumId}/grading-presets/`),
      ]);

      setTerms(termsResponse.terms || []);
      setCurriculumLevels(levelsResponse.levels || []);
      setAssessmentTypes(typesResponse.assessment_types || []);
      setGradingPresets(presetsResponse.grading_presets || []);
    } catch (error: any) {
      toast.error('Failed to load dependent data');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const payload = {
        ...formData,
        academic_year: parseInt(formData.academic_year),
        term: parseInt(formData.term),
        curriculum_level: parseInt(formData.curriculum_level),
        assessment_type: parseInt(formData.assessment_type),
        grading_preset: parseInt(formData.grading_preset),
        decimal_points: parseInt(formData.decimal_points),
      };

      await api.post('/api/school/academics/assessments/create/', payload);
      toast.success('Assessment created successfully');
      setShowModal(false);
      fetchAssessments();

      // Reset form
      setFormData({
        academic_year: '',
        term: '',
        curriculum_level: '',
        assessment_type: '',
        grading_preset: '',
        grading_option: 'mean_scores',
        decimal_points: '0',
        start_date: '',
        end_date: '',
        show_ranking: false,
        is_combined: false,
      });
      setTerms([]);
    } catch (error: any) {
      toast.error(error.message || 'Failed to create assessment');
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'complete':
        return 'bg-green-100 text-green-700';
      case 'pending':
        return 'bg-yellow-100 text-yellow-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const handleSelectAll = () => {
    if (selectedAssessments.length === assessments.length) {
      setSelectedAssessments([]);
    } else {
      setSelectedAssessments(assessments.map(a => a.id));
    }
  };

  const handleSelectAssessment = (assessmentId: number) => {
    setSelectedAssessments(prev =>
      prev.includes(assessmentId)
        ? prev.filter(id => id !== assessmentId)
        : [...prev, assessmentId]
    );
  };

  const handleBatchUpdate = () => {
    // Set default to today with current time
    const now = new Date();
    setSelectedDate(now);
    setSelectedTime({
      hours: now.getHours().toString().padStart(2, '0'),
      minutes: now.getMinutes().toString().padStart(2, '0')
    });
    setBatchField('close_at');
    setShowCalendarDropdown(false);
    setShowBatchModal(true);
  };

  const handleTimeChange = (type: 'hours' | 'minutes', value: string) => {
    // Only allow numeric input
    const numValue = value.replace(/\D/g, '');

    if (type === 'hours') {
      const hours = Math.min(23, Math.max(0, parseInt(numValue) || 0));
      setSelectedTime(prev => ({ ...prev, hours: hours.toString().padStart(2, '0') }));
    } else {
      const minutes = Math.min(59, Math.max(0, parseInt(numValue) || 0));
      setSelectedTime(prev => ({ ...prev, minutes: minutes.toString().padStart(2, '0') }));
    }
  };

  const incrementTime = (type: 'hours' | 'minutes') => {
    if (type === 'hours') {
      const current = parseInt(selectedTime.hours) || 0;
      const newValue = current >= 23 ? 0 : current + 1;
      setSelectedTime(prev => ({ ...prev, hours: newValue.toString().padStart(2, '0') }));
    } else {
      const current = parseInt(selectedTime.minutes) || 0;
      const newValue = current >= 59 ? 0 : current + 1;
      setSelectedTime(prev => ({ ...prev, minutes: newValue.toString().padStart(2, '0') }));
    }
  };

  const decrementTime = (type: 'hours' | 'minutes') => {
    if (type === 'hours') {
      const current = parseInt(selectedTime.hours) || 0;
      const newValue = current <= 0 ? 23 : current - 1;
      setSelectedTime(prev => ({ ...prev, hours: newValue.toString().padStart(2, '0') }));
    } else {
      const current = parseInt(selectedTime.minutes) || 0;
      const newValue = current <= 0 ? 59 : current - 1;
      setSelectedTime(prev => ({ ...prev, minutes: newValue.toString().padStart(2, '0') }));
    }
  };

  const handleConfirmBatchUpdate = async () => {
    if (!selectedDate) {
      toast.error('Please select a date');
      return;
    }

    if (selectedAssessments.length === 0) {
      toast.error('No assessments selected');
      return;
    }

    // Combine date and time
    const scheduledDateTime = new Date(selectedDate);
    scheduledDateTime.setHours(parseInt(selectedTime.hours), parseInt(selectedTime.minutes), 0, 0);

    setBatchUpdating(true);
    try {
      const response = await api.post<{ message: string; updated_count: number }>(
        '/api/school/academics/assessments/batch-update/',
        {
          assessment_ids: selectedAssessments,
          field: batchField,
          value: scheduledDateTime.toISOString()
        }
      );

      toast.success(response.message || `Updated ${response.updated_count} assessment(s)`);
      setShowBatchModal(false);
      setSelectedAssessments([]);
      fetchAssessments();
    } catch (error: any) {
      toast.error(error.message || 'Failed to batch update assessments');
    } finally {
      setBatchUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading assessments...</p>
        </div>
      </div>
    );
  }

  return (
    <A4Container>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <NotebookPen className="w-6 h-6 text-gray-700" />
          <h1 className="text-2xl font-bold text-gray-900">Assessments</h1>
        </div>
        <div className="flex items-center gap-2">
          {/* Batch Actions - show when assessments are selected */}
          {selectedAssessments.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-colors text-sm">
                  <Zap className="w-4 h-4" />
                  Batch Action ({selectedAssessments.length})
                  <ChevronDown className="w-4 h-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={handleBatchUpdate}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <span>Batch Update</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <Button
            onClick={() => setShowModal(true)}
            className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Assessment
          </Button>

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
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem
                onClick={handleBatchUpdate}
                className="flex items-center gap-2 cursor-pointer"
              >
                <span>Batch Update</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-6">
        <Select value={assessmentTypeFilter} onValueChange={setAssessmentTypeFilter}>
          <SelectTrigger className="w-64 px-4">
            <SelectValue placeholder="Assessment Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            {assessmentTypes.map((type) => (
              <SelectItem key={type.id} value={type.id.toString()}>
                {type.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48 px-4">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      {assessments.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <NotebookPen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Assessments Found</h3>
          <p className="text-gray-600 mb-6">Get started by creating your first assessment</p>
          <Button
            onClick={() => setShowModal(true)}
            className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Assessment
          </Button>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="border-b border-gray-200 bg-gray-50">
              <tr>
                <th className="py-3 px-4 w-12">
                  <Checkbox
                    checked={selectedAssessments.length === assessments.length}
                    onCheckedChange={handleSelectAll}
                  />
                </th>
                <th className="text-left py-3 px-4 text-sm font-bold text-gray-700">Assessment</th>
                <th className="text-left py-3 px-4 text-sm font-bold text-gray-700">Category</th>
                <th className="text-left py-3 px-4 text-sm font-bold text-gray-700">Mean Grade</th>
                <th className="text-left py-3 px-4 text-sm font-bold text-gray-700">Results</th>
                <th className="text-left py-3 px-4 text-sm font-bold text-gray-700">Closed</th>
                <th className="text-left py-3 px-4 text-sm font-bold text-gray-700">Created At</th>
                <th className="text-right py-3 px-4 text-sm font-bold text-gray-700">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {assessments.map((assessment) => (
                <tr key={assessment.id} className="hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <Checkbox
                      checked={selectedAssessments.includes(assessment.id)}
                      onCheckedChange={() => handleSelectAssessment(assessment.id)}
                    />
                  </td>
                  <td className="py-3 px-4">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {assessment.academic_year_name} {assessment.level_name} {assessment.term_name} {assessment.is_combined ? 'Combined' : assessment.assessment_type_name}
                      </p>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full font-medium ${
                      assessment.is_combined
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-green-100 text-green-700'
                    }`}>
                      {assessment.is_combined ? (
                        <>
                          <Files className="w-3.5 h-3.5" />
                          Combined
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Submission
                        </>
                      )}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-sm font-medium text-gray-900">
                      {assessment.mean_grade || '-'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`text-xs px-3 py-1.5 rounded-full font-medium capitalize ${getStatusBadgeColor(assessment.status)}`}>
                      {assessment.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-sm text-gray-900">{assessment.is_closed ? 'Yes' : 'No'}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-sm text-gray-600">
                      {new Date(assessment.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                      {' '}
                      {new Date(assessment.created_at).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => router.push(`/school/academics/assessments/${assessment.id}`)}
                      className="text-school-primary-navy hover:text-school-primary-navy/80 text-sm font-medium inline-flex items-center gap-1"
                    >
                      View <ChevronRight className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Assessment Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-6 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Add Assessment</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto flex flex-col">
              <div className="flex-1 p-6 space-y-5">
                {/* Academic Year - Always visible first */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Academic Year <span className="text-red-500">*</span>
                  </label>
                  <Select
                    value={formData.academic_year}
                    onValueChange={handleAcademicYearChange}
                  >
                    <SelectTrigger className="w-full h-11">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      {academicYears.map((year) => (
                        <SelectItem key={year.id} value={year.id.toString()}>
                          {year.name} {year.curriculum_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Show other fields only after academic year is selected */}
                {formData.academic_year && (
                  <div className="grid grid-cols-2 gap-x-6 gap-y-5">
                    {/* Academic Session (Term) */}
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Academic Session <span className="text-red-500">*</span>
                      </label>
                      <Select
                        value={formData.term}
                        onValueChange={(value) => setFormData({ ...formData, term: value })}
                      >
                        <SelectTrigger className="w-full h-11">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {terms.map((term) => (
                            <SelectItem key={term.id} value={term.id.toString()}>
                              {term.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Academic Level */}
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Academic Level <span className="text-red-500">*</span>
                      </label>
                      <Select
                        value={formData.curriculum_level}
                        onValueChange={(value) => setFormData({ ...formData, curriculum_level: value })}
                      >
                        <SelectTrigger className="w-full h-11">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {curriculumLevels.map((level) => (
                            <SelectItem key={level.id} value={level.id.toString()}>
                              {level.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Assessment Type */}
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Assessment Type <span className="text-red-500">*</span>
                      </label>
                      <Select
                        value={formData.assessment_type}
                        onValueChange={(value) => setFormData({ ...formData, assessment_type: value })}
                      >
                        <SelectTrigger className="w-full h-11">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {assessmentTypes.map((type) => (
                            <SelectItem key={type.id} value={type.id.toString()}>
                              {type.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Grading Preset */}
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Grading Preset <span className="text-red-500">*</span>
                      </label>
                      <Select
                        value={formData.grading_preset}
                        onValueChange={(value) => setFormData({ ...formData, grading_preset: value })}
                      >
                        <SelectTrigger className="w-full h-11">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {gradingPresets.map((preset) => (
                            <SelectItem key={preset.id} value={preset.id.toString()}>
                              {preset.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Grading Option */}
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Grading Option <span className="text-red-500">*</span>
                      </label>
                      <Select
                        value={formData.grading_option}
                        onValueChange={(value) => setFormData({ ...formData, grading_option: value })}
                      >
                        <SelectTrigger className="w-full h-11">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mean_scores">Use Mean Scores</SelectItem>
                          <SelectItem value="mean_points">Use Mean Points</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Decimal Points */}
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Decimal Points <span className="text-red-500">*</span>
                      </label>
                      <Select
                        value={formData.decimal_points}
                        onValueChange={(value) => setFormData({ ...formData, decimal_points: value })}
                      >
                        <SelectTrigger className="w-full h-11">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="0">0</SelectItem>
                          <SelectItem value="1">1</SelectItem>
                          <SelectItem value="2">2</SelectItem>
                          <SelectItem value="3">3</SelectItem>
                          <SelectItem value="4">4</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Start and End Date - Only show after term is selected */}
                    {formData.term && (
                      <>
                        {/* Start Date */}
                        <div>
                          <label className="block text-sm font-medium text-gray-900 mb-2">
                            Start Date <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="date"
                            value={formData.start_date}
                            onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                            className="w-full h-11 px-3 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
                          />
                        </div>

                        {/* End Date */}
                        <div>
                          <label className="block text-sm font-medium text-gray-900 mb-2">
                            End Date <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="date"
                            value={formData.end_date}
                            onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                            className="w-full h-11 px-3 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
                          />
                        </div>
                      </>
                    )}

                    {/* Checkboxes */}
                    <div className="col-span-2 flex items-center gap-8 pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={formData.show_ranking}
                          onCheckedChange={(checked) => setFormData({ ...formData, show_ranking: checked as boolean })}
                          className="border-gray-300 data-[state=checked]:bg-school-primary-navy data-[state=checked]:border-school-primary-navy"
                        />
                        <span className="text-sm font-medium text-gray-700">Show Ranking</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={formData.is_combined}
                          onCheckedChange={(checked) => setFormData({ ...formData, is_combined: checked as boolean })}
                          className="border-gray-300 data-[state=checked]:bg-school-primary-navy data-[state=checked]:border-school-primary-navy"
                        />
                        <span className="text-sm font-medium text-gray-700">Combined Assessments</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm text-gray-700 font-medium hover:bg-gray-200 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: '#1E293B' }}
                >
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Batch Update Modal */}
      {showBatchModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg overflow-hidden w-80">
            {/* Header */}
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Batch Update</h2>
              <button
                type="button"
                onClick={() => setShowBatchModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="px-4 py-4 space-y-4">
              {/* Selected count */}
              <div className="text-sm text-gray-600">
                {selectedAssessments.length} assessment(s) selected
              </div>

              {/* Field Select */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Field</label>
                <Select value={batchField} onValueChange={setBatchField}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select field" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="close_at">Close At</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Date/Time for close_at */}
              {batchField === 'close_at' && (
                <>
                  {/* Date Select Button */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                    <button
                      onClick={() => setShowCalendarDropdown(!showCalendarDropdown)}
                      className="w-full px-3 py-2 text-left text-sm border border-gray-300 rounded-md hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-school-primary-navy focus:border-transparent flex items-center justify-between"
                    >
                      <span className={selectedDate ? 'text-gray-900' : 'text-gray-500'}>
                        {selectedDate
                          ? selectedDate.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })
                          : 'Select date'
                        }
                      </span>
                      <CalendarIcon className="w-4 h-4 text-gray-500" />
                    </button>

                    {/* Calendar Dropdown */}
                    {showCalendarDropdown && (
                      <div className="mt-2 border border-gray-200 rounded-lg bg-white shadow-lg">
                        <Calendar
                          mode="single"
                          selected={selectedDate}
                          onSelect={(date) => {
                            setSelectedDate(date);
                            setShowCalendarDropdown(false);
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Time Input */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Time</label>
                    <div className="flex items-center gap-2">
                      {/* Hours */}
                      <div className="flex flex-col items-center">
                        <button
                          type="button"
                          onClick={() => incrementTime('hours')}
                          className="p-1 hover:bg-gray-100 rounded transition-colors"
                        >
                          <ChevronUp className="w-4 h-4 text-gray-600" />
                        </button>
                        <input
                          type="text"
                          value={selectedTime.hours}
                          onChange={(e) => handleTimeChange('hours', e.target.value)}
                          maxLength={2}
                          className="w-14 h-10 px-2 text-center text-base font-semibold border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
                          placeholder="HH"
                        />
                        <button
                          type="button"
                          onClick={() => decrementTime('hours')}
                          className="p-1 hover:bg-gray-100 rounded transition-colors"
                        >
                          <ChevronDown className="w-4 h-4 text-gray-600" />
                        </button>
                      </div>
                      <span className="text-xl font-bold text-gray-700">:</span>
                      {/* Minutes */}
                      <div className="flex flex-col items-center">
                        <button
                          type="button"
                          onClick={() => incrementTime('minutes')}
                          className="p-1 hover:bg-gray-100 rounded transition-colors"
                        >
                          <ChevronUp className="w-4 h-4 text-gray-600" />
                        </button>
                        <input
                          type="text"
                          value={selectedTime.minutes}
                          onChange={(e) => handleTimeChange('minutes', e.target.value)}
                          maxLength={2}
                          className="w-14 h-10 px-2 text-center text-base font-semibold border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
                          placeholder="MM"
                        />
                        <button
                          type="button"
                          onClick={() => decrementTime('minutes')}
                          className="p-1 hover:bg-gray-100 rounded transition-colors"
                        >
                          <ChevronDown className="w-4 h-4 text-gray-600" />
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex justify-end gap-2">
              <button
                onClick={() => setShowBatchModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmBatchUpdate}
                disabled={batchUpdating || !selectedDate}
                className="px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 text-sm font-medium"
              >
                {batchUpdating ? 'Updating...' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </A4Container>
  );
}
