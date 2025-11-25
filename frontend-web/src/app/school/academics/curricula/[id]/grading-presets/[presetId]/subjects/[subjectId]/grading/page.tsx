'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  X,
  Trash2,
  Plus,
  ChevronDown,
  Copy,
  ArrowLeft,
  Menu
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';

interface Grading {
  id: number;
  grade: string;
  min_score: number;
  max_score: number;
  remarks: string;
}

interface Grade {
  id: number;
  name: string;
  abbreviation: string;
  points: number;
}

interface PresetSubject {
  id: number;
  subject: number;
  subject_name: string;
  subject_code: string;
  subject_abbreviation: string;
  has_grading: boolean;
}

interface GradingPreset {
  id: number;
  name: string;
  grade_tag: number | null;
  grade_tag_name: string | null;
  preset_subjects: PresetSubject[];
}

export default function SubjectGradingPage() {
  const router = useRouter();
  const params = useParams();
  const curriculumId = params.id as string;
  const presetId = params.presetId as string;
  const subjectId = params.subjectId as string;

  const [gradings, setGradings] = useState<Grading[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [presetSubjects, setPresetSubjects] = useState<PresetSubject[]>([]);
  const [currentSubject, setCurrentSubject] = useState<PresetSubject | null>(null);
  const [preset, setPreset] = useState<GradingPreset | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [selectedGrading, setSelectedGrading] = useState<Grading | null>(null);
  const [adding, setAdding] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copying, setCopying] = useState(false);
  const actionsMenuRef = useRef<HTMLDivElement>(null);
  const [formData, setFormData] = useState({
    grade: '',
    min_score: '',
    max_score: '',
    remarks: ''
  });

  useEffect(() => {
    fetchGradings();
    fetchPresetData();
  }, [subjectId]);

  // Close actions menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target as Node)) {
        setShowActionsMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchGradings = async () => {
    try {
      const data = await api.get<{ gradings: Grading[] }>(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/${subjectId}/gradings`
      );
      setGradings(data.gradings);
    } catch (error) {
      console.error('Failed to load gradings');
    } finally {
      setLoading(false);
    }
  };

  const fetchGrades = async (gradeTagId?: number | null) => {
    try {
      // If preset has a grade_tag, filter by that tag
      // If no grade_tag (null/undefined), filter for untagged grades only
      let url = `/api/school/academics/curricula/${curriculumId}/grades`;
      if (gradeTagId) {
        url += `?tag=${gradeTagId}`;
      } else {
        url += `?untagged=true`;
      }
      const data = await api.get<{ grades: Grade[] }>(url);
      setGrades(data.grades);
    } catch (error) {
      console.error('Failed to load grades');
    }
  };

  const fetchPresetData = async () => {
    try {
      const data = await api.get<GradingPreset>(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}`
      );
      setPreset(data);
      setPresetSubjects(data.preset_subjects || []);
      const current = data.preset_subjects?.find((s: PresetSubject) => s.subject === parseInt(subjectId));
      setCurrentSubject(current || null);

      // Fetch grades filtered by the preset's grade_tag
      fetchGrades(data.grade_tag);
    } catch (error) {
      console.error('Failed to load preset data');
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.grade || !formData.min_score || !formData.max_score || !formData.remarks) {
      toast.error('All fields are required');
      return;
    }
    setAdding(true);
    try {
      // Find the selected grade to get its abbreviation
      const selectedGrade = grades.find(g => g.id === parseInt(formData.grade));
      if (!selectedGrade) {
        toast.error('Invalid grade selected');
        setAdding(false);
        return;
      }

      await api.post(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/${subjectId}/gradings/create`,
        {
          grade: selectedGrade.abbreviation,
          min_score: parseFloat(formData.min_score),
          max_score: parseFloat(formData.max_score),
          remarks: formData.remarks
        }
      );
      toast.success('Grade range added successfully');
      setShowAddModal(false);
      setFormData({ grade: '', min_score: '', max_score: '', remarks: '' });
      fetchGradings();
    } catch (error: any) {
      toast.error(error.message || 'Failed to add grade range');
    } finally {
      setAdding(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGrading || !formData.grade || !formData.min_score || !formData.max_score || !formData.remarks) {
      toast.error('All fields are required');
      return;
    }
    setUpdating(true);
    try {
      // Find the selected grade to get its abbreviation
      const selectedGrade = grades.find(g => g.id === parseInt(formData.grade));
      if (!selectedGrade) {
        toast.error('Invalid grade selected');
        setUpdating(false);
        return;
      }

      await api.patch(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/${subjectId}/gradings/${selectedGrading.id}`,
        {
          grade: selectedGrade.abbreviation,
          min_score: parseFloat(formData.min_score),
          max_score: parseFloat(formData.max_score),
          remarks: formData.remarks
        }
      );
      toast.success('Grade range updated successfully');
      setShowUpdateModal(false);
      setSelectedGrading(null);
      setFormData({ grade: '', min_score: '', max_score: '', remarks: '' });
      fetchGradings();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update grade range');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedGrading) return;
    setDeleting(true);
    try {
      await api.delete(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/${subjectId}/gradings/${selectedGrading.id}`
      );
      toast.success('Grade range deleted successfully');
      setShowUpdateModal(false);
      setSelectedGrading(null);
      fetchGradings();
    } catch (error) {
      toast.error('Failed to delete grade range');
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyGrading = async (targetSubjectId: number) => {
    setCopying(true);
    try {
      await api.post(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/${subjectId}/gradings/copy`,
        { target_subject_id: targetSubjectId }
      );
      toast.success('Grading copied successfully');
      setShowActionsMenu(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to copy grading');
    } finally {
      setCopying(false);
    }
  };

  const openUpdateModal = (grading: Grading) => {
    setSelectedGrading(grading);
    // Find the grade by abbreviation to get its ID
    const matchedGrade = grades.find(g => g.abbreviation === grading.grade);
    setFormData({
      grade: matchedGrade ? matchedGrade.id.toString() : grading.grade.toString(),
      min_score: grading.min_score.toString(),
      max_score: grading.max_score.toString(),
      remarks: grading.remarks
    });
    setShowUpdateModal(true);
  };

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading grading configuration...</p>
          </div>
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
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-gray-900">Subject Grading</h1>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add Grade
                </button>

                {/* Actions Dropdown */}
                <div className="relative" ref={actionsMenuRef}>
                  <button
                    onClick={() => setShowActionsMenu(!showActionsMenu)}
                    className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors text-sm bg-white"
                  >
                    Actions
                    <ChevronDown className="w-4 h-4" />
                  </button>

                  {showActionsMenu && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                      {/* Copy Grading */}
                      <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase">
                        Copy Grading To
                      </div>
                      {presetSubjects
                        .filter(s => s.subject !== parseInt(subjectId))
                        .map(subject => (
                          <button
                            key={subject.subject}
                            onClick={() => handleCopyGrading(subject.subject)}
                            disabled={copying}
                            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
                          >
                            <Copy className="w-4 h-4" />
                            {subject.subject_name}
                          </button>
                        ))}

                      <hr className="my-2 border-gray-200" />

                      {/* Navigate to other subjects */}
                      <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase">
                        Other Subjects
                      </div>
                      {presetSubjects
                        .filter(s => s.subject !== parseInt(subjectId))
                        .map(subject => (
                          <button
                            key={subject.subject}
                            onClick={() => {
                              router.push(`/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/${subject.subject}/grading`);
                              setShowActionsMenu(false);
                            }}
                            className="w-full flex items-center justify-between px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                          >
                            <span>{subject.subject_name}</span>
                            {subject.has_grading && (
                              <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded">
                                Complete
                              </span>
                            )}
                          </button>
                        ))}

                      <hr className="my-2 border-gray-200" />

                      <button
                        onClick={() => {
                          router.back();
                          setShowActionsMenu(false);
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Go Back
                      </button>

                      <button
                        onClick={() => {
                          router.push(`/school/academics/curricula/${curriculumId}/grading-presets`);
                          setShowActionsMenu(false);
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        <Menu className="w-4 h-4" />
                        All Grading Presets
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Subject Info */}
          {currentSubject && (
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-bold text-gray-900">{currentSubject.subject_name}</h2>
                <p className="text-sm text-gray-600">{currentSubject.subject_code}</p>
                <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                  currentSubject.has_grading
                    ? 'bg-green-100 text-green-700'
                    : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {currentSubject.has_grading ? 'Complete' : 'Pending'}
                </span>
              </div>
              <p className="text-xs text-gray-500">
                Using grades: <span className="font-medium text-gray-700">{preset?.grade_tag_name || 'Untagged'}</span>
              </p>
            </div>
          )}

          {/* Grade Ranges Section */}
          <div className="space-y-3">

            {gradings.length === 0 ? (
              <div className="text-center py-8 text-gray-500 text-sm border border-gray-200 rounded-lg">
                No grade ranges configured yet. Click "Add Grade" to create one.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-gray-200">
                    <thead>
                      <tr className="border-b border-gray-200 bg-gray-50">
                        <th className="text-left py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Minimum</th>
                        <th className="text-left py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Maximum</th>
                        <th className="text-left py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Grade</th>
                        <th className="text-left py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Remarks</th>
                        <th className="text-right py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {gradings.map((grading) => (
                        <tr key={grading.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-2 px-2 border border-gray-200">
                            <p className="text-sm text-gray-700">{grading.min_score}</p>
                          </td>
                          <td className="py-2 px-2 border border-gray-200">
                            <p className="text-sm text-gray-700">{grading.max_score}</p>
                          </td>
                          <td className="py-2 px-2 border border-gray-200">
                            <p className="text-sm font-medium text-gray-900">
                              {grading.grade}
                            </p>
                          </td>
                          <td className="py-2 px-2 border border-gray-200">
                            <p className="text-sm text-gray-700">{grading.remarks}</p>
                          </td>
                          <td className="py-2 px-2 text-right border border-gray-200">
                            <button
                              onClick={() => openUpdateModal(grading)}
                              className="text-xs text-school-primary-navy hover:underline font-medium"
                            >
                              Update
                            </button>
                            <span className="mx-1.5 text-gray-300">|</span>
                            <button
                              onClick={() => openUpdateModal(grading)}
                              className="text-xs text-school-primary-navy hover:underline font-medium"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="text-xs text-gray-600">
                  Showing 1 - {gradings.length} of {gradings.length}
                </div>
              </>
            )}
          </div>
        </div>
      </A4Container>

      {/* Add Grade Range Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !adding && setShowAddModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-[#D0E76A] border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-900">Add Grade Range</h2>
              <button
                type="button"
                onClick={() => !adding && setShowAddModal(false)}
                disabled={adding}
                className="p-1 hover:bg-[#C0D75A] rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAdd}>
              <div className="p-4 space-y-3">
                {/* Grade */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Grade <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.grade}
                    onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                    required
                  >
                    <option value="">Select grade</option>
                    {grades.map((grade) => (
                      <option key={grade.id} value={grade.id}>
                        {grade.name} ({grade.abbreviation})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Min and Max Score - Side by Side */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Min Score <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.min_score}
                      onChange={(e) => setFormData({ ...formData, min_score: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                      placeholder="79.50"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Max Score <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.max_score}
                      onChange={(e) => setFormData({ ...formData, max_score: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                      placeholder="100.00"
                      required
                    />
                  </div>
                </div>

                {/* Remarks */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Remarks <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.remarks}
                    onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                    placeholder="e.g., Excellent"
                    required
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  disabled={adding}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 bg-school-primary-navy text-sm"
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

      {/* Update Grade Range Modal - Right Side */}
      {showUpdateModal && selectedGrading && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !updating && !deleting && setShowUpdateModal(false)}
          ></div>

          <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-xl overflow-y-auto">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-[#D0E76A] border-b border-gray-200 sticky top-0">
              <h2 className="text-base font-semibold text-gray-900">Update Grade Range</h2>
              <button
                type="button"
                onClick={() => !updating && !deleting && setShowUpdateModal(false)}
                disabled={updating || deleting}
                className="p-1 hover:bg-[#C0D75A] rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleUpdate}>
              <div className="p-4 space-y-4">
                {/* Grade */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Grade <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.grade}
                    onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    required
                  >
                    <option value="">Select grade</option>
                    {grades.map((grade) => (
                      <option key={grade.id} value={grade.id}>
                        {grade.name} ({grade.abbreviation})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Min and Max Score */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Min Score <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.min_score}
                      onChange={(e) => setFormData({ ...formData, min_score: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Max Score <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.max_score}
                      onChange={(e) => setFormData({ ...formData, max_score: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                      required
                    />
                  </div>
                </div>

                {/* Remarks */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Remarks <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.remarks}
                    onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    required
                  />
                </div>
              </div>

              {/* Separator */}
              <hr className="border-gray-200" />

              {/* Delete Section */}
              <div className="p-4">
                <button
                  type="button"
                  onClick={handleDelete}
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
                  onClick={() => setShowUpdateModal(false)}
                  disabled={updating || deleting}
                  className="px-4 py-2 bg-[#98C1D9] hover:bg-[#88B1C9] text-gray-900 rounded-lg transition-colors disabled:opacity-50 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating || deleting}
                  className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 bg-school-primary-navy text-sm"
                >
                  {updating ? (
                    <>
                      <div className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Updating...
                    </>
                  ) : (
                    'Update Grade Range'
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
