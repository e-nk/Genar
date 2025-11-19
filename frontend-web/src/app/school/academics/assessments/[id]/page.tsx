'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  SquarePen,
  ChevronDown,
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
  mean_grade: string;
  created_at: string;
  updated_at: string;
}

export default function AssessmentDashboardPage() {
  const router = useRouter();
  const params = useParams();
  const assessmentId = params.id as string;

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [loading, setLoading] = useState(true);
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Configuration switches
  const [hidePreviousAssessment, setHidePreviousAssessment] = useState(false);
  const [hidePaperResults, setHidePaperResults] = useState(false);
  const [hideParentRemarks, setHideParentRemarks] = useState(false);

  useEffect(() => {
    fetchAssessment();
  }, [assessmentId]);

  const fetchAssessment = async () => {
    try {
      const data = await api.get<Assessment>(`/api/school/academics/assessments/${assessmentId}`);
      setAssessment(data);
    } catch (error) {
      toast.error('Failed to load assessment');
    } finally {
      setLoading(false);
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

  const handleCombinationSettings = () => {
    toast.info('Combination settings coming soon!');
    setShowActionsMenu(false);
  };

  const handleGrade = () => {
    toast.info('Grading coming soon!');
    setShowActionsMenu(false);
  };

  const handleRank = () => {
    toast.info('Ranking coming soon!');
    setShowActionsMenu(false);
  };

  const handleCloseAssessment = () => {
    toast.info('Close assessment coming soon!');
    setShowActionsMenu(false);
  };

  const handleDuplicate = () => {
    toast.info('Duplicate assessment coming soon!');
    setShowActionsMenu(false);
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
                  onClick={() => toast.info('Update coming soon!')}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
                >
                  <SquarePen className="w-4 h-4" />
                  Update
                </button>

                <div className="relative">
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
                        <button
                          onClick={handleCombinationSettings}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                        >
                          <Settings className="w-4 h-4" />
                          <span>Combination Settings</span>
                        </button>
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
                          <LockKeyhole className="w-4 h-4" />
                          <span>Close & Prevent Changes</span>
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
                        data={[
                          { name: "graded", value: 0, fill: "var(--color-graded)" }
                        ]}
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
                          0%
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
                        <p className="text-xl font-bold text-gray-900">0</p>
                        <p className="text-xs text-gray-600">Students Graded</p>
                      </div>
                    </div>

                    {/* Students Enrolled */}
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-school-primary-navy flex items-center justify-center flex-shrink-0">
                        <SquarePenIcon className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <p className="text-xl font-bold text-gray-900">0</p>
                        <p className="text-xs text-gray-600">Students Enrolled</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Performance Section */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 mb-2">Performance</h3>
                  <ChartContainer
                    config={{
                      count: {
                        label: "Count",
                        color: "hsl(var(--chart-2))",
                      },
                    }}
                    className="h-[80px] w-full"
                  >
                    <BarChart
                      data={[
                        { grade: "Overall", count: 0 },
                      ]}
                      layout="vertical"
                      margin={{ left: 60, right: 20, top: 5, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" />
                      <YAxis
                        type="category"
                        dataKey="grade"
                        width={50}
                        tick={{ fill: '#374151', fontSize: 11 }}
                      />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar
                        dataKey="count"
                        fill="var(--color-count)"
                        radius={[0, 4, 4, 0]}
                      />
                    </BarChart>
                  </ChartContainer>
                </div>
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
                    <p className="text-sm font-medium text-gray-900">{assessment.mean_grade || '-'}</p>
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
                        onCheckedChange={setHidePreviousAssessment}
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
                        onCheckedChange={setHidePaperResults}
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
                        onCheckedChange={setHideParentRemarks}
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
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">Delete Assessment</h2>
                <p className="text-sm text-gray-600">This action cannot be undone</p>
              </div>
            </div>

            <p className="text-gray-700 mb-6">
              Are you sure you want to delete this assessment? All associated data will be permanently removed.
            </p>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete Assessment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
