'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  SquarePen,
  ChevronDown,
  ChevronUp,
  Settings,
  ClipboardCheck,
  ArrowDownWideNarrow,
  LockKeyhole,
  Copy,
  Menu as MenuIcon,
  Trash2,
  Tag,
  X,
  AlertTriangle,
  Check,
  Unlock,
  SquarePen as SquarePenIcon,
  CircleCheck,
  CircleX,
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';
import ActivityCard from '@/components/school/ActivityCard';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { RadialBarChart, RadialBar, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar } from '@/components/ui/calendar';

interface Assessment {
  id: number;
  academic_year: number;
  term: number;
  curriculum_level: number;
  assessment_type: number;
  grading_preset: number;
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
  close_at: string | null;
  open_at: string | null;
  mean_grade: string;
  created_at: string;
  updated_at: string;
  // Report configuration options
  hide_parent_remarks: boolean;
  hide_paper_results: boolean;
  hide_previous_assessment: boolean;
}

interface Statistics {
  total_enrolled: number;
  total_graded: number;
  grading_percentage: number;
  mean_grade: string;
  mean_points: number;
  overall_mean_score: number;
  grade_distribution: Array<{
    grade: string;
    count: number;
    mean_score: number;
  }>;
}

export default function AssessmentDashboardPage() {
  const router = useRouter();
  const params = useParams();
  const assessmentId = params.id as string;

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [showRankModal, setShowRankModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [grading, setGrading] = useState(false);
  const [ranking, setRanking] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState({ hours: '00', minutes: '00' });
  const [showCalendarDropdown, setShowCalendarDropdown] = useState(false);

  // Ref for actions menu
  const actionsMenuRef = useRef<HTMLDivElement>(null);

  // Configuration switches
  const [hidePreviousAssessment, setHidePreviousAssessment] = useState(false);
  const [hidePaperResults, setHidePaperResults] = useState(false);
  const [hideParentRemarks, setHideParentRemarks] = useState(false);

  // Form data for update modal
  const [academicYears, setAcademicYears] = useState<any[]>([]);
  const [terms, setTerms] = useState<any[]>([]);
  const [curriculumLevels, setCurriculumLevels] = useState<any[]>([]);
  const [assessmentTypes, setAssessmentTypes] = useState<any[]>([]);
  const [gradingPresets, setGradingPresets] = useState<any[]>([]);

  const [updateFormData, setUpdateFormData] = useState({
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
    fetchAssessment();
    fetchStatistics();
  }, [assessmentId]);

  // Close actions menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target as Node)) {
        setShowActionsMenu(false);
      }
    };

    if (showActionsMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showActionsMenu]);

  const fetchAssessment = async () => {
    try {
      const data = await api.get<Assessment>(`/api/school/academics/assessments/${assessmentId}`);
      setAssessment(data);
      // Initialize configuration switches from fetched data
      setHidePreviousAssessment(data.hide_previous_assessment || false);
      setHidePaperResults(data.hide_paper_results || false);
      setHideParentRemarks(data.hide_parent_remarks || false);
    } catch (error) {
      toast.error('Failed to load assessment');
    } finally {
      setLoading(false);
    }
  };

  // Save configuration option to backend
  const updateConfigOption = async (field: string, value: boolean) => {
    try {
      await api.patch(`/api/school/academics/assessments/${assessmentId}/`, { [field]: value });
      // Update local assessment state
      if (assessment) {
        setAssessment({ ...assessment, [field]: value });
      }
    } catch (error) {
      toast.error('Failed to update configuration');
      // Revert the switch state on error
      if (field === 'hide_previous_assessment') setHidePreviousAssessment(!value);
      if (field === 'hide_paper_results') setHidePaperResults(!value);
      if (field === 'hide_parent_remarks') setHideParentRemarks(!value);
    }
  };

  const fetchStatistics = async () => {
    try {
      setLoadingStats(true);
      const data = await api.get<Statistics>(`/api/school/academics/assessments/${assessmentId}/statistics/`);
      setStatistics(data);
    } catch (error: any) {
      console.error('Error fetching statistics:', error);
      // Don't show error toast, just use default zeros
      setStatistics({
        total_enrolled: 0,
        total_graded: 0,
        grading_percentage: 0,
        mean_grade: '-',
        mean_points: 0,
        overall_mean_score: 0,
        grade_distribution: []
      });
    } finally {
      setLoadingStats(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/api/school/academics/assessments/${assessmentId}`);
      toast.success('Assessment deleted successfully');
      router.push('/school/academics/assessments');
    } catch (error) {
      toast.error('Failed to delete assessment');
    } finally {
      setDeleting(false);
    }
  };

  const fetchUpdateFormData = async () => {
    if (!assessment) return;

    try {
      // Fetch academic years
      const yearsResponse = await api.get<{ academic_years: any[] }>('/api/school/academics/academic-years/');
      setAcademicYears(yearsResponse.academic_years || []);

      // Find curriculum from the selected academic year
      const selectedYear = yearsResponse.academic_years?.find((y: any) => y.id === assessment.academic_year);
      if (!selectedYear || !selectedYear.curriculum) {
        toast.error('Selected academic year has no curriculum');
        return;
      }

      const curriculumId = selectedYear.curriculum;

      // Fetch all dependent data
      const [termsResponse, levelsResponse, typesResponse, presetsResponse] = await Promise.all([
        api.get<{ terms: any[] }>(`/api/school/academics/academic-years/${assessment.academic_year}/terms/`),
        api.get<{ levels: any[] }>(`/api/school/academics/curricula/${curriculumId}/levels/`),
        api.get<{ assessment_types: any[] }>(`/api/school/academics/curricula/${curriculumId}/assessment-types/`),
        api.get<{ grading_presets: any[] }>(`/api/school/academics/curricula/${curriculumId}/grading-presets/`),
      ]);

      setTerms(termsResponse.terms || []);
      setCurriculumLevels(levelsResponse.levels || []);
      setAssessmentTypes(typesResponse.assessment_types || []);
      setGradingPresets(presetsResponse.grading_presets || []);

      // Prefill form data with current assessment values
      setUpdateFormData({
        academic_year: assessment.academic_year.toString(),
        term: assessment.term.toString(),
        curriculum_level: assessment.curriculum_level.toString(),
        assessment_type: assessment.assessment_type.toString(),
        grading_preset: assessment.grading_preset.toString(),
        grading_option: assessment.grading_option,
        decimal_points: assessment.decimal_points.toString(),
        start_date: assessment.start_date,
        end_date: assessment.end_date,
        show_ranking: assessment.show_ranking,
        is_combined: assessment.is_combined,
      });

      setShowUpdateModal(true);
    } catch (error: any) {
      toast.error('Failed to load form data');
    }
  };

  const handleUpdateAcademicYearChange = async (yearId: string) => {
    setUpdateFormData({
      ...updateFormData,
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
        api.get<{ terms: any[] }>(`/api/school/academics/academic-years/${yearId}/terms/`),
        api.get<{ levels: any[] }>(`/api/school/academics/curricula/${curriculumId}/levels/`),
        api.get<{ assessment_types: any[] }>(`/api/school/academics/curricula/${curriculumId}/assessment-types/`),
        api.get<{ grading_presets: any[] }>(`/api/school/academics/curricula/${curriculumId}/grading-presets/`),
      ]);

      setTerms(termsResponse.terms || []);
      setCurriculumLevels(levelsResponse.levels || []);
      setAssessmentTypes(typesResponse.assessment_types || []);
      setGradingPresets(presetsResponse.grading_presets || []);
    } catch (error: any) {
      toast.error('Failed to load dependent data');
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);

    try {
      const payload = {
        academic_year: parseInt(updateFormData.academic_year),
        term: parseInt(updateFormData.term),
        curriculum_level: parseInt(updateFormData.curriculum_level),
        assessment_type: parseInt(updateFormData.assessment_type),
        grading_preset: parseInt(updateFormData.grading_preset),
        grading_option: updateFormData.grading_option,
        decimal_points: parseInt(updateFormData.decimal_points),
        start_date: updateFormData.start_date,
        end_date: updateFormData.end_date,
        show_ranking: updateFormData.show_ranking,
        is_combined: updateFormData.is_combined,
      };

      await api.patch(`/api/school/academics/assessments/${assessmentId}/`, payload);
      toast.success('Assessment updated successfully');
      setShowUpdateModal(false);
      fetchAssessment(); // Refresh assessment data
    } catch (error: any) {
      toast.error(error.message || 'Failed to update assessment');
    } finally {
      setUpdating(false);
    }
  };

  const handleCombinationSettings = () => {
    setShowActionsMenu(false);
    router.push(`/school/academics/assessments/${assessmentId}/combinations`);
  };

  const handleGrade = () => {
    setShowActionsMenu(false);
    setShowGradeModal(true);
  };

  const handleConfirmGrade = async () => {
    setGrading(true);
    try {
      await api.post(`/api/school/academics/assessments/${assessmentId}/regrade/`);
      toast.success('Grades recalculated successfully');
      setShowGradeModal(false);
      fetchStatistics(); // Refresh statistics
    } catch (error: any) {
      toast.error(error.message || 'Failed to regrade assessment');
    } finally {
      setGrading(false);
    }
  };

  const handleRank = () => {
    setShowActionsMenu(false);
    setShowRankModal(true);
  };

  const handleConfirmRank = async () => {
    setRanking(true);
    try {
      await api.post(`/api/school/academics/assessments/${assessmentId}/rerank/`);
      toast.success('Ranks recalculated successfully');
      setShowRankModal(false);
      fetchStatistics(); // Refresh statistics
    } catch (error: any) {
      toast.error(error.message || 'Failed to rerank assessment');
    } finally {
      setRanking(false);
    }
  };

  const handleCloseAssessment = () => {
    setShowActionsMenu(false);
    // Set default to today with current time
    const now = new Date();
    setSelectedDate(now);
    setSelectedTime({
      hours: now.getHours().toString().padStart(2, '0'),
      minutes: now.getMinutes().toString().padStart(2, '0')
    });
    setShowCalendarDropdown(false);
    setShowCloseModal(true);
  };

  const handleConfirmScheduleClose = async () => {
    if (!selectedDate) {
      toast.error('Please select a date');
      return;
    }

    // Combine date and time
    const scheduledDateTime = new Date(selectedDate);
    scheduledDateTime.setHours(parseInt(selectedTime.hours), parseInt(selectedTime.minutes), 0, 0);

    const now = new Date();
    const isCurrentlyClosed = assessment?.is_closed;
    const isFutureDate = scheduledDateTime > now;

    setScheduling(true);
    try {
      if (isFutureDate) {
        // Schedule for future
        const endpoint = isCurrentlyClosed ? 'schedule-open' : 'schedule-close';
        const payload = isCurrentlyClosed
          ? { open_at: scheduledDateTime.toISOString() }
          : { close_at: scheduledDateTime.toISOString() };

        const response = await api.post<Assessment>(
          `/api/school/academics/assessments/${assessmentId}/${endpoint}/`,
          payload
        );
        toast.success(isCurrentlyClosed
          ? 'Assessment scheduled to open'
          : 'Assessment scheduled to close'
        );
        setShowCloseModal(false);
        setAssessment(response);
      } else {
        // Close/Open immediately
        const response = await api.post<Assessment>(
          `/api/school/academics/assessments/${assessmentId}/toggle-close/`
        );
        toast.success(response.is_closed
          ? 'Assessment closed'
          : 'Assessment opened'
        );
        setShowCloseModal(false);
        setAssessment(response);
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to update assessment');
    } finally {
      setScheduling(false);
    }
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

  const handleDuplicate = () => {
    setShowActionsMenu(false);
    setShowDuplicateModal(true);
  };

  const handleConfirmDuplicate = async () => {
    setDuplicating(true);
    try {
      const response = await api.post<Assessment>(
        `/api/school/academics/assessments/${assessmentId}/duplicate/`
      );
      toast.success('Assessment duplicated successfully');
      setShowDuplicateModal(false);
      // Navigate to the new duplicated assessment
      router.push(`/school/academics/assessments/${response.id}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to duplicate assessment');
    } finally {
      setDuplicating(false);
    }
  };

  const handleAllAssessments = () => {
    router.push('/school/academics/assessments');
    setShowActionsMenu(false);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading assessment...</p>
        </div>
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Assessment not found</p>
        <button
          onClick={() => router.back()}
          className="mt-4 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  // Prepare chart data
  const radialChartData = [
    {
      name: "graded",
      value: statistics?.grading_percentage || 0,
      fill: "hsl(var(--chart-1))"
    }
  ];

  // Prepare grade distribution data with Overall at the top
  const gradeDistributionData = statistics?.grade_distribution
    ? [
        {
          grade: 'Overall',
          count: statistics.total_graded,
          mean_score: statistics.overall_mean_score || 0
        },
        ...statistics.grade_distribution
      ]
    : [];

  // Custom tooltip component
  const CustomGradeTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white border border-gray-300 rounded-lg shadow-lg p-3">
          <p className="font-semibold text-gray-900 mb-1">{data.grade}</p>
          <p className="text-sm text-gray-700">Mean score: {data.mean_score}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <>
      <A4Container>
        <div className="space-y-6">
          {/* Header */}
          <div className="bg-[#D0E76A] rounded-lg border border-gray-200 py-3 px-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h1 className="text-xl font-bold text-gray-900">
                    {assessment.academic_year_name} {assessment.level_name} {assessment.term_name} {assessment.is_combined ? 'Combined' : assessment.assessment_type_name}
                  </h1>
                  {assessment.is_combined && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                      <Tag className="w-3.5 h-3.5" />
                      Combined
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-0.5">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium capitalize ${getStatusBadgeColor(assessment.status)}`}>
                    {assessment.status === 'complete' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    )}
                    {assessment.status}
                  </span>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                    assessment.is_closed ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                  }`}>
                    {assessment.is_closed ? (
                      <>
                        <LockKeyhole className="w-3.5 h-3.5" />
                        Closed
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3.5 h-3.5" />
                        Open
                      </>
                    )}
                  </span>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                    assessment.show_ranking ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>
                    <ArrowDownWideNarrow className="w-3.5 h-3.5" />
                    {assessment.show_ranking ? 'Ranked' : 'Not Ranked'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={fetchUpdateFormData}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
                >
                  <SquarePen className="w-4 h-4" />
                  Update
                </button>

                <div className="relative" ref={actionsMenuRef}>
                  <button
                    onClick={() => setShowActionsMenu(!showActionsMenu)}
                    className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors text-sm bg-white"
                  >
                    Actions
                    <ChevronDown className="w-4 h-4" />
                  </button>

                  {showActionsMenu && (
                    <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                      <div className="p-1">
                        {assessment.is_combined && (
                          <button
                            onClick={handleCombinationSettings}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                          >
                            <Settings className="w-4 h-4" />
                            <span>Combination Settings</span>
                          </button>
                        )}
                        <button
                          onClick={handleGrade}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                        >
                          <ClipboardCheck className="w-4 h-4" />
                          <span>Grade</span>
                        </button>
                        <button
                          onClick={handleRank}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                        >
                          <ArrowDownWideNarrow className="w-4 h-4" />
                          <span>Rank</span>
                        </button>
                        <button
                          onClick={handleCloseAssessment}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                        >
                          {assessment.is_closed ? (
                            <>
                              <Unlock className="w-4 h-4" />
                              <span>Open & Allow Changes</span>
                            </>
                          ) : (
                            <>
                              <LockKeyhole className="w-4 h-4" />
                              <span>Close & Prevent Changes</span>
                            </>
                          )}
                        </button>
                        <button
                          onClick={handleDuplicate}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                        >
                          <Copy className="w-4 h-4" />
                          <span>Duplicate</span>
                        </button>
                        <button
                          onClick={handleAllAssessments}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                        >
                          <MenuIcon className="w-4 h-4" />
                          <span>All Assessments</span>
                        </button>
                        <div className="my-1 border-t border-gray-200"></div>
                        <button
                          onClick={() => {
                            setShowActionsMenu(false);
                            setShowDeleteModal(true);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-red-50 transition-colors text-left text-sm text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="flex gap-6">
            {/* Left Content */}
            <div className="flex-1 space-y-6">
              {/* Statistics Card */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h2 className="text-lg font-bold text-gray-900 mb-2">Statistics</h2>
                <hr className="border-gray-200 mb-3" />

                {loadingStats ? (
                  <div className="flex items-center justify-center h-40">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-navy"></div>
                  </div>
                ) : (
                  <>
                    {/* Grading Progress and Student Stats */}
                    <div className="flex items-center gap-8 mb-4">
                      {/* Radial Chart - Grading Progress */}
                      <div className="flex-shrink-0">
                        <ChartContainer
                          config={{
                            graded: {
                              label: "Graded",
                              color: "hsl(var(--chart-1))",
                            },
                          }}
                          className="h-[140px] w-[140px]"
                        >
                          <RadialBarChart
                            data={radialChartData}
                            startAngle={90}
                            endAngle={-270}
                            innerRadius={50}
                            outerRadius={70}
                          >
                            <RadialBar
                              dataKey="value"
                              cornerRadius={10}
                              background={{ fill: "#f0f0f0" }}
                            />
                            <text
                              x="50%"
                              y="45%"
                              textAnchor="middle"
                              dominantBaseline="middle"
                              className="fill-gray-900 text-2xl font-bold"
                            >
                              {statistics?.grading_percentage || 0}%
                            </text>
                            <text
                              x="50%"
                              y="60%"
                              textAnchor="middle"
                              dominantBaseline="middle"
                              className="fill-gray-600 text-xs"
                            >
                              Graded
                            </text>
                          </RadialBarChart>
                        </ChartContainer>
                      </div>

                      {/* Student Stats */}
                      <div className="flex-1 flex items-center justify-around">
                        {/* Students Graded */}
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-school-primary-navy flex items-center justify-center flex-shrink-0">
                            <Check className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <p className="text-xl font-bold text-gray-900">{statistics?.total_graded || 0}</p>
                            <p className="text-xs text-gray-600">Students Graded</p>
                          </div>
                        </div>

                        {/* Students Enrolled */}
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-school-primary-navy flex items-center justify-center flex-shrink-0">
                            <SquarePenIcon className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <p className="text-xl font-bold text-gray-900">{statistics?.total_enrolled || 0}</p>
                            <p className="text-xs text-gray-600">Students Enrolled</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Performance Section */}
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900 mb-2">
                        Performance {statistics?.mean_grade && statistics.mean_grade !== '-' && (
                          <span className="ml-2 text-xs font-normal text-gray-600">
                            (Mean Grade: {statistics.mean_grade})
                          </span>
                        )}
                      </h3>
                      {gradeDistributionData.length > 0 ? (
                        <ChartContainer
                          config={{
                            count: {
                              label: "Count",
                              color: "hsl(var(--chart-2))",
                            },
                          }}
                          className="h-[140px] w-full"
                        >
                          <BarChart
                            data={gradeDistributionData}
                            layout="vertical"
                            margin={{ left: 50, right: 20, top: 5, bottom: 5 }}
                            barSize={16}
                          >
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                            <XAxis type="number" />
                            <YAxis
                              type="category"
                              dataKey="grade"
                              width={45}
                              tick={{ fill: '#374151', fontSize: 11 }}
                            />
                            <ChartTooltip content={<CustomGradeTooltip />} />
                            <Bar
                              dataKey="count"
                              fill="var(--color-count)"
                              radius={[0, 8, 8, 0]}
                            />
                          </BarChart>
                        </ChartContainer>
                      ) : (
                        <div className="text-center py-8 text-gray-500 text-sm">
                          No grading data yet. Start grading to see performance statistics.
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Assessment Details Card */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h2 className="text-lg font-bold text-gray-900 mb-3">Assessment Details</h2>
                <hr className="border-gray-200 mb-4" />
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Academic Year</p>
                    <p className="text-sm font-medium text-gray-900">{assessment.academic_year_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Term</p>
                    <p className="text-sm font-medium text-gray-900">{assessment.term_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Level</p>
                    <p className="text-sm font-medium text-gray-900">{assessment.level_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Assessment Type</p>
                    <p className="text-sm font-medium text-gray-900">{assessment.assessment_type_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Grading Preset</p>
                    <p className="text-sm font-medium text-gray-900">{assessment.grading_preset_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Grading Option</p>
                    <p className="text-sm font-medium text-gray-900 capitalize">
                      {assessment.grading_option.replace('_', ' ')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Decimal Points</p>
                    <p className="text-sm font-medium text-gray-900">{assessment.decimal_points}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Start Date</p>
                    <p className="text-sm font-medium text-gray-900">
                      {new Date(assessment.start_date).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">End Date</p>
                    <p className="text-sm font-medium text-gray-900">
                      {new Date(assessment.end_date).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Mean Grade</p>
                    <p className="text-sm font-medium text-gray-900">{statistics?.mean_grade || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Category</p>
                    <p className="text-sm font-medium text-gray-900 capitalize">{assessment.category}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Show Ranking</p>
                    <p className="text-sm font-medium text-gray-900">{assessment.show_ranking ? 'Yes' : 'No'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="w-80 flex-shrink-0 space-y-6">
              {/* Configuration Card */}
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <div className="bg-[#D0E76A] px-4 py-3">
                  <h3 className="text-sm font-semibold text-gray-900">Configuration</h3>
                </div>
                <div className="p-4 space-y-4">
                  {/* Hide Previous Assessment */}
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <label htmlFor="hide-previous" className="text-sm font-medium text-gray-900 cursor-pointer">
                        Hide Previous Assessment
                      </label>
                      <p className="text-xs text-gray-500 mt-0.5">Student results report</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {hidePreviousAssessment ? (
                        <CircleCheck className="w-4 h-4 text-green-600" />
                      ) : (
                        <CircleX className="w-4 h-4 text-red-600" />
                      )}
                      <Switch
                        id="hide-previous"
                        checked={hidePreviousAssessment}
                        onCheckedChange={(checked) => {
                          setHidePreviousAssessment(checked);
                          updateConfigOption('hide_previous_assessment', checked);
                        }}
                      />
                    </div>
                  </div>

                  <hr className="border-gray-200" />

                  {/* Hide Paper Results */}
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <label htmlFor="hide-paper" className="text-sm font-medium text-gray-900 cursor-pointer">
                        Hide Paper Results
                      </label>
                      <p className="text-xs text-gray-500 mt-0.5">Student results report</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {hidePaperResults ? (
                        <CircleCheck className="w-4 h-4 text-green-600" />
                      ) : (
                        <CircleX className="w-4 h-4 text-red-600" />
                      )}
                      <Switch
                        id="hide-paper"
                        checked={hidePaperResults}
                        onCheckedChange={(checked) => {
                          setHidePaperResults(checked);
                          updateConfigOption('hide_paper_results', checked);
                        }}
                      />
                    </div>
                  </div>

                  <hr className="border-gray-200" />

                  {/* Hide Parent Remarks */}
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <label htmlFor="hide-remarks" className="text-sm font-medium text-gray-900 cursor-pointer">
                        Hide Parent Remarks
                      </label>
                      <p className="text-xs text-gray-500 mt-0.5">Student results report</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {hideParentRemarks ? (
                        <CircleCheck className="w-4 h-4 text-green-600" />
                      ) : (
                        <CircleX className="w-4 h-4 text-red-600" />
                      )}
                      <Switch
                        id="hide-remarks"
                        checked={hideParentRemarks}
                        onCheckedChange={(checked) => {
                          setHideParentRemarks(checked);
                          updateConfigOption('hide_parent_remarks', checked);
                        }}
                      />
                    </div>
                  </div>

                  <hr className="border-gray-200" />

                  {/* Closing Date */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-1">Closing Date</h4>
                    <p className="text-sm text-gray-700">
                      {new Date(assessment.end_date).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
              </div>

              {/* Activity Card */}
              <ActivityCard
                createdAt={assessment.created_at}
                updatedAt={assessment.updated_at}
              />
            </div>
          </div>
        </div>
      </A4Container>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-red-600">Delete Record</h2>
            </div>

            {/* Content */}
            <div className="px-6 py-4">
              <p className="text-gray-700">All data associated will be lost.</p>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 text-sm font-medium"
              >
                {deleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Update Assessment Modal */}
      {showUpdateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowUpdateModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-6 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Update Assessment</h2>
              <button
                type="button"
                onClick={() => setShowUpdateModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleUpdate} className="flex-1 overflow-y-auto flex flex-col">
              <div className="flex-1 p-6 space-y-5">
                {/* Academic Year - Always visible first */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Academic Year <span className="text-red-500">*</span>
                  </label>
                  <Select
                    value={updateFormData.academic_year}
                    onValueChange={handleUpdateAcademicYearChange}
                  >
                    <SelectTrigger className="w-full h-11">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      {academicYears.map((year: any) => (
                        <SelectItem key={year.id} value={year.id.toString()}>
                          {year.name} {year.curriculum_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Show other fields only after academic year is selected */}
                {updateFormData.academic_year && (
                  <div className="grid grid-cols-2 gap-x-6 gap-y-5">
                    {/* Academic Session (Term) */}
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Academic Session <span className="text-red-500">*</span>
                      </label>
                      <Select
                        value={updateFormData.term}
                        onValueChange={(value) => setUpdateFormData({ ...updateFormData, term: value })}
                      >
                        <SelectTrigger className="w-full h-11">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {terms.map((term: any) => (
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
                        value={updateFormData.curriculum_level}
                        onValueChange={(value) => setUpdateFormData({ ...updateFormData, curriculum_level: value })}
                      >
                        <SelectTrigger className="w-full h-11">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {curriculumLevels.map((level: any) => (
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
                        value={updateFormData.assessment_type}
                        onValueChange={(value) => setUpdateFormData({ ...updateFormData, assessment_type: value })}
                      >
                        <SelectTrigger className="w-full h-11">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {assessmentTypes.map((type: any) => (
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
                        value={updateFormData.grading_preset}
                        onValueChange={(value) => setUpdateFormData({ ...updateFormData, grading_preset: value })}
                      >
                        <SelectTrigger className="w-full h-11">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {gradingPresets.map((preset: any) => (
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
                        value={updateFormData.grading_option}
                        onValueChange={(value) => setUpdateFormData({ ...updateFormData, grading_option: value })}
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
                        value={updateFormData.decimal_points}
                        onValueChange={(value) => setUpdateFormData({ ...updateFormData, decimal_points: value })}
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
                    {updateFormData.term && (
                      <>
                        {/* Start Date */}
                        <div>
                          <label className="block text-sm font-medium text-gray-900 mb-2">
                            Start Date <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="date"
                            value={updateFormData.start_date}
                            onChange={(e) => setUpdateFormData({ ...updateFormData, start_date: e.target.value })}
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
                            value={updateFormData.end_date}
                            onChange={(e) => setUpdateFormData({ ...updateFormData, end_date: e.target.value })}
                            className="w-full h-11 px-3 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
                          />
                        </div>
                      </>
                    )}

                    {/* Checkboxes */}
                    <div className="col-span-2 pt-2 flex gap-6">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={updateFormData.show_ranking}
                          onCheckedChange={(checked) => setUpdateFormData({ ...updateFormData, show_ranking: checked as boolean })}
                          className="border-gray-300 data-[state=checked]:bg-school-primary-navy data-[state=checked]:border-school-primary-navy"
                        />
                        <span className="text-sm font-medium text-gray-700">Show Ranking</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={updateFormData.is_combined}
                          onCheckedChange={(checked) => setUpdateFormData({ ...updateFormData, is_combined: checked as boolean })}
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
                  onClick={() => setShowUpdateModal(false)}
                  className="px-4 py-2 text-sm text-gray-700 font-medium hover:bg-gray-200 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="px-4 py-2 text-sm rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                  style={{ backgroundColor: '#1E293B' }}
                >
                  {updating ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Duplicate Confirmation Modal */}
      {showDuplicateModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Confirm Action</h2>
            </div>

            {/* Content */}
            <div className="px-6 py-4">
              <p className="text-gray-700">Confirm you want to duplicate</p>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setShowDuplicateModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDuplicate}
                disabled={duplicating}
                className="px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 text-sm font-medium"
              >
                {duplicating ? 'Duplicating...' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Close/Open Modal */}
      {showCloseModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg overflow-hidden w-72">
            {/* Header */}
            <div className="px-4 py-3 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-900">Confirm Action</h2>
            </div>

            {/* Content */}
            <div className="px-4 py-3">
              {/* Date/Time Label */}
              <label className="block text-sm font-medium text-gray-700 mb-2">Date Time</label>

              {/* Date Select Button */}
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
                <ChevronDown className="w-4 h-4 text-gray-500" />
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
                    disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                  />
                </div>
              )}

              {/* Time Input */}
              <div className="mt-3">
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
                      className="w-12 h-9 px-2 text-center text-base font-semibold border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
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
                      className="w-12 h-9 px-2 text-center text-base font-semibold border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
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
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex justify-end gap-2">
              <button
                onClick={() => setShowCloseModal(false)}
                className="px-3 py-1.5 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmScheduleClose}
                disabled={scheduling || !selectedDate}
                className="px-3 py-1.5 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 text-sm font-medium"
              >
                {scheduling ? 'Processing...' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Grade Confirmation Modal */}
      {showGradeModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Confirm Action</h2>
            </div>

            {/* Content */}
            <div className="px-6 py-4">
              <p className="text-gray-700">Confirm you want to Grade Results</p>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setShowGradeModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmGrade}
                disabled={grading}
                className="px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 text-sm font-medium"
              >
                {grading ? 'Processing...' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rank Confirmation Modal */}
      {showRankModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Confirm Action</h2>
            </div>

            {/* Content */}
            <div className="px-6 py-4">
              <p className="text-gray-700">Confirm you want to Rank Results</p>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setShowRankModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRank}
                disabled={ranking}
                className="px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 text-sm font-medium"
              >
                {ranking ? 'Processing...' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
