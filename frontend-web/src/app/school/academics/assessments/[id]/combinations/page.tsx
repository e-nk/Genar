'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  Settings,
  Plus,
  SquarePen,
  Tag,
  Check,
  AlertTriangle,
  LockKeyhole,
  Unlock,
  ArrowDownWideNarrow,
  X,
  Search,
  Trash2,
  Loader2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';

interface Assessment {
  id: number;
  academic_year: number;
  term: number;
  curriculum_level: number;
  assessment_type: number;
  academic_year_name: string;
  term_name: string;
  level_name: string;
  assessment_type_name: string;
  is_combined: boolean;
  status: string;
  is_closed: boolean;
  show_ranking: boolean;
}

interface CombinationItem {
  id: number;
  source_assessment_id: number;
  name: string;
  assessment_type_name: string;
  mean_grade: string;
  mean_points: number;
  grading_status: string;
  percentage: number;
  order: number;
}

interface AvailableAssessment {
  id: number;
  name: string;
  assessment_type_name: string;
  status: string;
}

export default function AssessmentCombinationsPage() {
  const router = useRouter();
  const params = useParams();
  const assessmentId = params.id as string;

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [combinations, setCombinations] = useState<CombinationItem[]>([]);
  const [totalPercentage, setTotalPercentage] = useState(0);
  const [deficit, setDeficit] = useState(100);
  const [contributionStatus, setContributionStatus] = useState('incomplete');
  const [loading, setLoading] = useState(true);

  // Add Assessment Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [availableAssessments, setAvailableAssessments] = useState<AvailableAssessment[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAssessment, setSelectedAssessment] = useState<AvailableAssessment | null>(null);
  const [percentageInput, setPercentageInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [loadingAvailable, setLoadingAvailable] = useState(false);

  // Combine Modal
  const [showCombineModal, setShowCombineModal] = useState(false);
  const [combining, setCombining] = useState(false);

  // Delete
  const [deleting, setDeleting] = useState<number | null>(null);

  useEffect(() => {
    fetchAssessment();
    fetchCombinations();
  }, [assessmentId]);

  const fetchAssessment = async () => {
    try {
      const data = await api.get<Assessment>(`/api/school/academics/assessments/${assessmentId}`);
      setAssessment(data);

      // Redirect if assessment is not combined
      if (!data.is_combined) {
        toast.error('This assessment is not set as combined');
        router.push(`/school/academics/assessments/${assessmentId}`);
      }
    } catch (error) {
      toast.error('Failed to load assessment');
      router.push('/school/academics/assessments');
    } finally {
      setLoading(false);
    }
  };

  const fetchCombinations = async () => {
    try {
      const data = await api.get<{
        combinations: CombinationItem[];
        total_percentage: number;
        deficit: number;
        contribution_status: string;
      }>(`/api/school/academics/assessments/${assessmentId}/combinations/`);

      setCombinations(data.combinations || []);
      setTotalPercentage(data.total_percentage || 0);
      setDeficit(data.deficit || 100);
      setContributionStatus(data.contribution_status || 'incomplete');
    } catch (error: any) {
      console.error('Failed to load combinations:', error?.message || error);
    }
  };

  const fetchAvailableAssessments = useCallback(async (search: string = '') => {
    setLoadingAvailable(true);
    try {
      const data = await api.get<{ assessments: AvailableAssessment[] }>(
        `/api/school/academics/assessments/${assessmentId}/available-for-combination/?search=${encodeURIComponent(search)}`
      );
      setAvailableAssessments(data.assessments || []);
    } catch (error) {
      console.error('Failed to load available assessments');
    } finally {
      setLoadingAvailable(false);
    }
  }, [assessmentId]);

  const handleOpenAddModal = () => {
    setShowAddModal(true);
    setSelectedAssessment(null);
    setPercentageInput('');
    setSearchQuery('');
    fetchAvailableAssessments();
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    fetchAvailableAssessments(value);
  };

  const handleAddAssessment = async () => {
    if (!selectedAssessment) {
      toast.error('Please select an assessment');
      return;
    }

    const percentage = parseFloat(percentageInput);
    if (isNaN(percentage) || percentage <= 0 || percentage > 100) {
      toast.error('Please enter a valid percentage (1-100)');
      return;
    }

    setAdding(true);
    try {
      await api.post(`/api/school/academics/assessments/${assessmentId}/combinations/add/`, {
        source_assessment_id: selectedAssessment.id,
        percentage_contribution: percentage,
      });

      toast.success('Assessment added successfully');
      setShowAddModal(false);
      fetchCombinations();
    } catch (error: any) {
      toast.error(error.message || 'Failed to add assessment');
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteCombination = async (combinationId: number) => {
    setDeleting(combinationId);
    try {
      await api.delete(`/api/school/academics/assessments/${assessmentId}/combinations/${combinationId}/`);
      toast.success('Assessment removed from combination');
      fetchCombinations();
    } catch (error: any) {
      toast.error(error.message || 'Failed to remove assessment');
    } finally {
      setDeleting(null);
    }
  };

  const handleCombine = async () => {
    if (contributionStatus !== 'complete') {
      toast.error('Combined assessments must total 100%');
      return;
    }

    setCombining(true);
    try {
      await api.post(`/api/school/academics/assessments/${assessmentId}/combinations/combine/`);
      toast.success('Assessments combined successfully');
      setShowCombineModal(false);
      fetchAssessment();
      fetchCombinations();
    } catch (error: any) {
      toast.error(error.message || 'Failed to combine assessments');
    } finally {
      setCombining(false);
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

  if (!assessment) {
    return null;
  }

  return (
    <>
      <A4Container>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings className="w-6 h-6 text-school-primary-navy" />
              <h1 className="text-2xl font-bold text-gray-900">Assessment Combinations</h1>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleOpenAddModal}
                className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors text-sm bg-white"
              >
                <Plus className="w-4 h-4" />
                Add Assessment
              </button>
              <button
                onClick={() => {
                  if (contributionStatus !== 'complete') {
                    toast.error('Combined assessments must total 100%');
                    return;
                  }
                  setShowCombineModal(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
              >
                <SquarePen className="w-4 h-4" />
                Combine
              </button>
            </div>
          </div>

          {/* Assessment Info and Status Pills */}
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-lg font-semibold text-gray-900">
              {assessment.academic_year_name} {assessment.level_name} {assessment.term_name} Combined
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
              <Tag className="w-3.5 h-3.5" />
              Combined
            </span>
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

          {/* Percentage Contribution Status */}
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-gray-900">Percentage Contribution:</span>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
              contributionStatus === 'complete' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}>
              {contributionStatus === 'complete' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5" />
              )}
              {contributionStatus === 'complete' ? 'Complete' : 'Incomplete'}
            </span>
            <span className="text-sm font-semibold text-gray-900">Deficit: <span className="font-bold">{deficit}%</span></span>
          </div>

          {/* Combinations Table */}
          {combinations.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <Settings className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Assessments Added</h3>
              <p className="text-gray-600 mb-6">Get started by adding assessments to this combination</p>
              <button
                onClick={handleOpenAddModal}
                className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
              >
                <Plus className="w-4 h-4" />
                Add Assessment
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="w-full">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Name</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Mean Grade</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Mean Points</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Grading Status</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Percentage</th>
                    <th className="text-right py-2 px-3 text-xs font-bold text-gray-700">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {combinations.map((combo) => (
                    <tr key={combo.id} className="hover:bg-gray-50">
                      <td className="py-2 px-3 text-sm text-gray-900">{combo.name}</td>
                      <td className="py-2 px-3 text-sm text-gray-900">{combo.mean_grade}</td>
                      <td className="py-2 px-3 text-sm text-gray-900">{combo.mean_points}</td>
                      <td className="py-2 px-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium capitalize ${getStatusBadgeColor(combo.grading_status)}`}>
                          {combo.grading_status === 'complete' ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <AlertTriangle className="w-3 h-3" />
                          )}
                          {combo.grading_status}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-sm font-semibold text-gray-900">{combo.percentage}%</td>
                      <td className="py-2 px-3 text-right">
                        <button
                          onClick={() => handleDeleteCombination(combo.id)}
                          disabled={deleting === combo.id}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {deleting === combo.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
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

      {/* Add Assessment Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-md overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Add Assessment</h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Content */}
            <div className="px-6 py-4 space-y-4">
              {/* Search */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Assessment</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder="Search assessments..."
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm"
                  />
                </div>
              </div>

              {/* Available Assessments List */}
              <div className="border border-gray-200 rounded-lg max-h-48 overflow-y-auto">
                {loadingAvailable ? (
                  <div className="p-4 text-center text-gray-500">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
                    Loading...
                  </div>
                ) : availableAssessments.length === 0 ? (
                  <div className="p-4 text-center text-gray-500 text-sm">
                    No assessments available
                  </div>
                ) : (
                  <div className="divide-y divide-gray-200">
                    {availableAssessments.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => setSelectedAssessment(a)}
                        className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors ${
                          selectedAssessment?.id === a.id ? 'bg-blue-50 border-l-4 border-school-primary-navy' : ''
                        }`}
                      >
                        <p className="text-sm font-medium text-gray-900">{a.name}</p>
                        <p className="text-xs text-gray-500">{a.assessment_type_name}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected Assessment */}
              {selectedAssessment && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm font-medium text-blue-900">Selected: {selectedAssessment.name}</p>
                </div>
              )}

              {/* Percentage Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Percentage Contribution</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={percentageInput}
                  onChange={(e) => setPercentageInput(e.target.value)}
                  placeholder="Enter percentage (1-100)"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">Current deficit: {deficit}%</p>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleAddAssessment}
                disabled={adding || !selectedAssessment || !percentageInput}
                className="px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 text-sm font-medium"
              >
                {adding ? 'Adding...' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Combine Modal */}
      {showCombineModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Combine Results</h2>
            </div>

            {/* Content */}
            <div className="px-6 py-4">
              <p className="text-gray-700">Combine all results for the selected assessments</p>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setShowCombineModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleCombine}
                disabled={combining}
                className="px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 text-sm font-medium"
              >
                {combining ? 'Combining...' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
