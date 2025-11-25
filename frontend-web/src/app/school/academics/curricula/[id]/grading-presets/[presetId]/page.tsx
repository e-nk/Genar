'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  X,
  Trash2,
  Plus
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';

interface PresetSubject {
  id: number;
  subject: number | null;
  subject_name: string;
  subject_code: string;
  subject_abbreviation: string;
  has_grading: boolean;
  is_overall: boolean;
  status: string;
}

interface GradingCriteria {
  id: number;
  considered_subjects: number[];
  considered_subject_names?: string[];
  priority: number;
  best_pick: number;
}

interface GradingPreset {
  id: number;
  name: string;
  status: 'complete' | 'pending';
  preset_subjects: PresetSubject[];
  subject_count?: number;
  grading_criteria?: GradingCriteria[];
}

export default function GradingPresetDetailPage() {
  const router = useRouter();
  const params = useParams();
  const curriculumId = params.id as string;
  const presetId = params.presetId as string;

  const [preset, setPreset] = useState<GradingPreset | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddCriteriaModal, setShowAddCriteriaModal] = useState(false);
  const [showUpdateCriteriaModal, setShowUpdateCriteriaModal] = useState(false);
  const [selectedCriteria, setSelectedCriteria] = useState<GradingCriteria | null>(null);
  const [adding, setAdding] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [criteriaFormData, setCriteriaFormData] = useState({
    considered_subjects: [] as number[],
    priority: 1,
    best_pick: 1
  });

  useEffect(() => {
    fetchPreset();
  }, [presetId]);

  const fetchPreset = async () => {
    try {
      const data = await api.get<GradingPreset>(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}`
      );
      setPreset(data);
    } catch (error) {
      toast.error('Failed to load grading preset');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCriteria = async (e: React.FormEvent) => {
    e.preventDefault();
    if (criteriaFormData.considered_subjects.length === 0) {
      toast.error('Please select at least one subject');
      return;
    }
    setAdding(true);
    try {
      await api.post(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/criteria/create`,
        criteriaFormData
      );
      toast.success('Grading criteria added successfully');
      setShowAddCriteriaModal(false);
      setCriteriaFormData({ considered_subjects: [], priority: 1, best_pick: 1 });
      fetchPreset();
    } catch (error: any) {
      toast.error(error.message || 'Failed to add grading criteria');
    } finally {
      setAdding(false);
    }
  };

  const handleUpdateCriteria = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCriteria || criteriaFormData.considered_subjects.length === 0) {
      toast.error('Please select at least one subject');
      return;
    }
    setUpdating(true);
    try {
      await api.patch(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/criteria/${selectedCriteria.id}`,
        criteriaFormData
      );
      toast.success('Grading criteria updated successfully');
      setShowUpdateCriteriaModal(false);
      setSelectedCriteria(null);
      setCriteriaFormData({ considered_subjects: [], priority: 1, best_pick: 1 });
      fetchPreset();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update grading criteria');
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteCriteria = async () => {
    if (!selectedCriteria) return;
    setDeleting(true);
    try {
      await api.delete(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/criteria/${selectedCriteria.id}`
      );
      toast.success('Grading criteria deleted successfully');
      setShowUpdateCriteriaModal(false);
      setSelectedCriteria(null);
      fetchPreset();
    } catch (error) {
      toast.error('Failed to delete grading criteria');
    } finally {
      setDeleting(false);
    }
  };

  const openUpdateCriteriaModal = (criteria: GradingCriteria) => {
    setSelectedCriteria(criteria);
    setCriteriaFormData({
      considered_subjects: criteria.considered_subjects || [],
      priority: criteria.priority,
      best_pick: criteria.best_pick
    });
    setShowUpdateCriteriaModal(true);
  };

  const toggleSubject = (subjectId: number) => {
    setCriteriaFormData(prev => {
      const newSubjects = prev.considered_subjects.includes(subjectId)
        ? prev.considered_subjects.filter(id => id !== subjectId)
        : [...prev.considered_subjects, subjectId];

      // Adjust best_pick if it exceeds number of selected subjects
      const newBestPick = prev.best_pick > newSubjects.length ? newSubjects.length : prev.best_pick;

      return {
        ...prev,
        considered_subjects: newSubjects,
        best_pick: newBestPick || 1
      };
    });
  };

  // Calculate total best picks for mean grade
  const totalBestPicks = preset?.grading_criteria?.reduce((sum, criteria) => sum + criteria.best_pick, 0) || 0;

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading grading preset...</p>
          </div>
        </div>
      </A4Container>
    );
  }

  if (!preset) {
    return (
      <A4Container>
        <div className="text-center py-12">
          <p className="text-gray-600">Grading preset not found</p>
        </div>
      </A4Container>
    );
  }

  return (
    <>
      <A4Container>
        <div className="space-y-6">
          {/* Header */}
          <div className="bg-[#D0E76A] rounded-lg border border-gray-200 py-3 px-6">
            <h1 className="text-xl font-bold text-gray-900">Grading Presets</h1>
          </div>

          {/* Preset Info */}
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-gray-900">
              {preset.name} [{preset.subject_count ?? 0} {preset.subject_count === 1 ? 'Subject' : 'Subjects'}]
            </h2>
            <span className={`text-xs px-2 py-0.5 rounded font-medium ${
              preset.status === 'complete'
                ? 'bg-green-100 text-green-700'
                : 'bg-yellow-100 text-yellow-700'
            }`}>
              {preset.status === 'complete' ? 'Complete' : 'Pending'}
            </span>
          </div>

          {/* Subjects Table */}
          <div className="space-y-4">
            {!preset.preset_subjects || preset.preset_subjects.length === 0 ? (
              <div className="text-center py-12 text-gray-500 text-sm">
                No subjects added to this preset yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-gray-200">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="text-left py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Name</th>
                      <th className="text-left py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Code</th>
                      <th className="text-left py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Abbreviation</th>
                      <th className="text-left py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Status</th>
                      <th className="text-right py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Regular subjects first, then Overall at the end */}
                    {preset.preset_subjects
                      .filter(s => !s.is_overall)
                      .map((subject) => (
                      <tr key={subject.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-2 px-2 border border-gray-200">
                          <p className="text-sm font-medium text-gray-900">{subject.subject_name}</p>
                        </td>
                        <td className="py-2 px-2 border border-gray-200">
                          <p className="text-sm text-gray-700">{subject.subject_code}</p>
                        </td>
                        <td className="py-2 px-2 border border-gray-200">
                          <p className="text-sm text-gray-700">{subject.subject_abbreviation}</p>
                        </td>
                        <td className="py-2 px-2 border border-gray-200">
                          {subject.has_grading ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700">
                              Complete
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-700">
                              Pending
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-right border border-gray-200">
                          <button
                            onClick={() => router.push(
                              `/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/${subject.subject}/grading`
                            )}
                            className="text-xs text-school-primary-navy hover:underline font-medium"
                          >
                            View Grading
                          </button>
                        </td>
                      </tr>
                    ))}
                    {/* Overall entry - always at the bottom */}
                    {preset.preset_subjects
                      .filter(s => s.is_overall)
                      .map((subject) => (
                      <tr key={subject.id} className="border-b border-gray-100 hover:bg-gray-50 bg-blue-50/30">
                        <td className="py-2 px-2 border border-gray-200">
                          <p className="text-sm font-bold text-gray-900">{subject.subject_name}</p>
                        </td>
                        <td className="py-2 px-2 border border-gray-200">
                          <p className="text-sm text-gray-700">{subject.subject_code}</p>
                        </td>
                        <td className="py-2 px-2 border border-gray-200">
                          <p className="text-sm text-gray-700">{subject.subject_abbreviation}</p>
                        </td>
                        <td className="py-2 px-2 border border-gray-200">
                          {subject.has_grading ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700">
                              Complete
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-700">
                              Pending
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-right border border-gray-200 space-x-2">
                          <span className="text-xs text-gray-500">Class & Head Teacher Remarks</span>
                          <span className="mx-1.5 text-gray-300">|</span>
                          <button
                            onClick={() => router.push(
                              `/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/overall-grading`
                            )}
                            className="text-xs text-school-primary-navy hover:underline font-medium"
                          >
                            View Grading
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Mean Grade Section */}
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            {/* Header */}
            <div className="bg-[#D0E76A] px-6 py-3 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-gray-900">Mean Grade</h3>
                <p className="text-sm text-gray-700 mt-0.5">
                  Best {totalBestPicks} will be used for mean grade
                </p>
              </div>
              <button
                onClick={() => setShowAddCriteriaModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
              >
                <Plus className="w-4 h-4" />
                Add Criteria
              </button>
            </div>

            {/* Content */}
            <div className="p-4">
              {!preset.grading_criteria || preset.grading_criteria.length === 0 ? (
                <div className="text-center py-12 text-gray-500 text-sm">
                  No grading criteria added yet. Click "Add Criteria" to create one.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-gray-200">
                    <thead>
                      <tr className="border-b border-gray-200 bg-gray-50">
                        <th className="text-left py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Considered Subjects</th>
                        <th className="text-left py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Priority</th>
                        <th className="text-left py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Best Pick</th>
                        <th className="text-right py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preset.grading_criteria.map((criteria) => {
                        // Chunk subject names into groups of 4
                        const chunkSubjects = (subjects: string[]) => {
                          const chunks = [];
                          for (let i = 0; i < subjects.length; i += 4) {
                            chunks.push(subjects.slice(i, i + 4));
                          }
                          return chunks;
                        };

                        const subjectChunks = criteria.considered_subject_names && criteria.considered_subject_names.length > 0
                          ? chunkSubjects(criteria.considered_subject_names)
                          : [];

                        return (
                          <tr key={criteria.id} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-2 px-2 border border-gray-200">
                              {subjectChunks.length > 0 ? (
                                <div className="text-sm text-gray-900">
                                  {subjectChunks.map((chunk, index) => (
                                    <div key={index}>
                                      {chunk.join(', ')}{index < subjectChunks.length - 1 ? ',' : ''}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-sm text-gray-900">
                                  {criteria.considered_subjects?.length || 0} subjects
                                </p>
                              )}
                            </td>
                          <td className="py-2 px-2 border border-gray-200">
                            <p className="text-sm text-gray-700">{criteria.priority}</p>
                          </td>
                          <td className="py-2 px-2 border border-gray-200">
                            <p className="text-sm text-gray-700">
                              {criteria.best_pick} of {criteria.considered_subjects?.length || 0}
                            </p>
                          </td>
                          <td className="py-2 px-2 text-right border border-gray-200">
                            <button
                              onClick={() => openUpdateCriteriaModal(criteria)}
                              className="text-xs text-school-primary-navy hover:underline font-medium"
                            >
                              Update
                            </button>
                            <span className="mx-1.5 text-gray-300">|</span>
                            <button
                              onClick={() => openUpdateCriteriaModal(criteria)}
                              className="text-xs text-school-primary-navy hover:underline font-medium"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </A4Container>

      {/* Add Criteria Modal */}
      {showAddCriteriaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !adding && setShowAddCriteriaModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-[#D0E76A] border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-900">Add Grading Criteria</h2>
              <button
                type="button"
                onClick={() => !adding && setShowAddCriteriaModal(false)}
                disabled={adding}
                className="p-1 hover:bg-[#C0D75A] rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddCriteria}>
              <div className="p-4 space-y-3">
                {/* Considered Subjects */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Considered Subjects <span className="text-red-500">*</span>
                  </label>
                  <div className="border border-gray-300 rounded-lg max-h-48 overflow-y-auto">
                    {!preset.preset_subjects || preset.preset_subjects.filter(s => !s.is_overall).length === 0 ? (
                      <div className="p-3 text-sm text-gray-500 text-center">
                        No subjects available
                      </div>
                    ) : (
                      <div className="p-2 space-y-1">
                        {preset.preset_subjects.filter(s => !s.is_overall).map((subject) => (
                          <label
                            key={subject.subject}
                            className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={criteriaFormData.considered_subjects.includes(subject.subject!)}
                              onChange={() => toggleSubject(subject.subject!)}
                              className="w-4 h-4 text-school-primary-navy border-gray-300 rounded focus:ring-2 focus:ring-school-primary-navy"
                            />
                            <span className="text-sm text-gray-900">{subject.subject_name}</span>
                            <span className="text-xs text-gray-500">({subject.subject_code})</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                  {criteriaFormData.considered_subjects.length > 0 && (
                    <p className="text-xs text-gray-500 mt-1">
                      {criteriaFormData.considered_subjects.length} subject{criteriaFormData.considered_subjects.length !== 1 ? 's' : ''} selected
                    </p>
                  )}
                </div>

                {/* Priority */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Priority <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={criteriaFormData.priority}
                    onChange={(e) => setCriteriaFormData({ ...criteriaFormData, priority: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                    required
                  >
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                    <option value={4}>4</option>
                    <option value={5}>5</option>
                    <option value={6}>6</option>
                  </select>
                </div>

                {/* Best Pick */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Best Pick <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={criteriaFormData.best_pick}
                    onChange={(e) => setCriteriaFormData({ ...criteriaFormData, best_pick: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                    required
                    disabled={criteriaFormData.considered_subjects.length === 0}
                  >
                    {Array.from({ length: criteriaFormData.considered_subjects.length || 1 }, (_, i) => i + 1).map(num => (
                      <option key={num} value={num}>
                        {num} of {criteriaFormData.considered_subjects.length || 1}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Footer */}
              <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddCriteriaModal(false)}
                  disabled={adding}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 bg-school-primary-navy"
                >
                  {adding ? (
                    <>
                      <div className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Adding...
                    </>
                  ) : (
                    'Submit'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Criteria Modal - Right Side */}
      {showUpdateCriteriaModal && selectedCriteria && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !updating && !deleting && setShowUpdateCriteriaModal(false)}
          ></div>

          <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-xl overflow-y-auto">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-[#D0E76A] border-b border-gray-200 sticky top-0">
              <h2 className="text-base font-semibold text-gray-900">Update Grading Criteria</h2>
              <button
                type="button"
                onClick={() => !updating && !deleting && setShowUpdateCriteriaModal(false)}
                disabled={updating || deleting}
                className="p-1 hover:bg-[#C0D75A] rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleUpdateCriteria}>
              <div className="p-4 space-y-4">
                {/* Considered Subjects */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Considered Subjects <span className="text-red-500">*</span>
                  </label>
                  <div className="border border-gray-300 rounded-lg max-h-48 overflow-y-auto">
                    {!preset.preset_subjects || preset.preset_subjects.filter(s => !s.is_overall).length === 0 ? (
                      <div className="p-3 text-sm text-gray-500 text-center">
                        No subjects available
                      </div>
                    ) : (
                      <div className="p-2 space-y-1">
                        {preset.preset_subjects.filter(s => !s.is_overall).map((subject) => (
                          <label
                            key={subject.subject}
                            className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={criteriaFormData.considered_subjects.includes(subject.subject!)}
                              onChange={() => toggleSubject(subject.subject!)}
                              className="w-4 h-4 text-school-primary-navy border-gray-300 rounded focus:ring-2 focus:ring-school-primary-navy"
                            />
                            <span className="text-sm text-gray-900">{subject.subject_name}</span>
                            <span className="text-xs text-gray-500">({subject.subject_code})</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                  {criteriaFormData.considered_subjects.length > 0 && (
                    <p className="text-xs text-gray-500 mt-1">
                      {criteriaFormData.considered_subjects.length} subject{criteriaFormData.considered_subjects.length !== 1 ? 's' : ''} selected
                    </p>
                  )}
                </div>

                {/* Priority */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Priority <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={criteriaFormData.priority}
                    onChange={(e) => setCriteriaFormData({ ...criteriaFormData, priority: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    required
                  >
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                    <option value={4}>4</option>
                    <option value={5}>5</option>
                    <option value={6}>6</option>
                  </select>
                </div>

                {/* Best Pick */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Best Pick <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={criteriaFormData.best_pick}
                    onChange={(e) => setCriteriaFormData({ ...criteriaFormData, best_pick: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    required
                    disabled={criteriaFormData.considered_subjects.length === 0}
                  >
                    {Array.from({ length: criteriaFormData.considered_subjects.length || 1 }, (_, i) => i + 1).map(num => (
                      <option key={num} value={num}>
                        {num} of {criteriaFormData.considered_subjects.length || 1}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Separator */}
              <hr className="border-gray-200" />

              {/* Delete Section */}
              <div className="p-4">
                <button
                  type="button"
                  onClick={handleDeleteCriteria}
                  disabled={updating || deleting}
                  className="flex items-center gap-2 text-red-600 hover:text-red-700 text-sm disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{deleting ? 'Deleting...' : 'Delete'}</span>
                </button>
              </div>

              {/* Footer */}
              <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowUpdateCriteriaModal(false)}
                  disabled={updating || deleting}
                  className="px-4 py-2 bg-[#98C1D9] hover:bg-[#88B1C9] text-gray-900 rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating || deleting}
                  className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 bg-school-primary-navy"
                >
                  {updating ? (
                    <>
                      <div className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Updating...
                    </>
                  ) : (
                    'Update Criteria'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
