'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  X,
  Trash2,
  Plus,
  Eye
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';

interface PresetSubject {
  id: number;
  subject: number;
  subject_name: string;
  subject_code: string;
  subject_abbreviation: string;
  priority: number;
}

interface GradingPreset {
  id: number;
  name: string;
  grade_tag?: number;
  grade_tag_name?: string;
  subjects?: number[];
  subject_names?: string[];
  preset_subjects?: PresetSubject[];
  subject_count?: number;
  status: 'complete' | 'pending';
  created_at: string;
  updated_at: string;
}

interface GradeTag {
  id: number;
  name: string;
}

interface Subject {
  id: number;
  name: string;
  abbreviation: string;
  code: string;
}

export default function CurriculumGradingPresetsPage() {
  const router = useRouter();
  const params = useParams();
  const curriculumId = params.id as string;

  const [gradingPresets, setGradingPresets] = useState<GradingPreset[]>([]);
  const [gradeTags, setGradeTags] = useState<GradeTag[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<GradingPreset | null>(null);
  const [adding, setAdding] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    grade_tag: '',
    subjects: [] as number[]
  });

  useEffect(() => {
    fetchGradingPresets();
    fetchGradeTags();
    fetchSubjects();
  }, [curriculumId]);

  const fetchGradingPresets = async () => {
    try {
      const data = await api.get<{ grading_presets: GradingPreset[] }>(
        `/api/school/academics/curricula/${curriculumId}/grading-presets`
      );
      console.log('Fetched grading presets:', data.grading_presets);
      setGradingPresets(data.grading_presets);
    } catch (error) {
      console.error('Failed to load grading presets');
    }
  };

  const fetchGradeTags = async () => {
    try {
      const data = await api.get<{ tags: GradeTag[] }>(
        `/api/school/academics/curricula/${curriculumId}/grade-tags`
      );
      setGradeTags(data.tags);
    } catch (error) {
      console.error('Failed to load grade tags');
    }
  };

  const fetchSubjects = async () => {
    try {
      const data = await api.get<{ subjects: Subject[] }>(
        `/api/school/academics/curricula/${curriculumId}/subjects`
      );
      setSubjects(data.subjects);
    } catch (error) {
      console.error('Failed to load subjects');
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || formData.subjects.length === 0) {
      toast.error('Name and at least one subject are required');
      return;
    }
    setAdding(true);
    try {
      // Step 1: Create the preset without subjects
      const payload: any = {
        name: formData.name
      };
      if (formData.grade_tag) {
        payload.grade_tag = parseInt(formData.grade_tag);
      }
      console.log('Creating grading preset with payload:', payload);
      const response = await api.post<{ preset: { id: number } }>(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/create`,
        payload
      );

      console.log('Preset created:', response);
      const presetId = response.preset.id;

      // Step 2: Add each subject to the preset
      console.log('Adding subjects to preset:', formData.subjects);
      for (const subjectId of formData.subjects) {
        await api.post(
          `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/add`,
          { subject_id: subjectId, priority: 1 }
        );
      }

      toast.success('Grading preset added successfully');
      setShowAddModal(false);
      setFormData({ name: '', grade_tag: '', subjects: [] });
      fetchGradingPresets();
    } catch (error: any) {
      console.error('Create error:', error);
      toast.error(error.message || 'Failed to add grading preset');
    } finally {
      setAdding(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPreset || !formData.name || formData.subjects.length === 0) {
      toast.error('Name and at least one subject are required');
      return;
    }
    setUpdating(true);
    try {
      // Step 1: Update preset name and tag
      const payload: any = {
        name: formData.name,
        grade_tag: formData.grade_tag ? parseInt(formData.grade_tag) : null
      };
      await api.patch(`/api/school/academics/curricula/${curriculumId}/grading-presets/${selectedPreset.id}`, payload);

      // Step 2: Get current subjects in the preset
      const currentSubjectIds = selectedPreset.preset_subjects?.map(ps => ps.subject) || [];

      // Step 3: Find subjects to remove (in current but not in formData)
      const subjectsToRemove = currentSubjectIds.filter(id => !formData.subjects.includes(id));

      // Step 4: Find subjects to add (in formData but not in current)
      const subjectsToAdd = formData.subjects.filter(id => !currentSubjectIds.includes(id));

      console.log('Current subjects:', currentSubjectIds);
      console.log('New subjects:', formData.subjects);
      console.log('Subjects to remove:', subjectsToRemove);
      console.log('Subjects to add:', subjectsToAdd);

      // Step 5: Remove subjects
      for (const subjectId of subjectsToRemove) {
        await api.delete(
          `/api/school/academics/curricula/${curriculumId}/grading-presets/${selectedPreset.id}/subjects/${subjectId}/remove`
        );
      }

      // Step 6: Add new subjects
      for (const subjectId of subjectsToAdd) {
        await api.post(
          `/api/school/academics/curricula/${curriculumId}/grading-presets/${selectedPreset.id}/subjects/add`,
          { subject_id: subjectId, priority: 1 }
        );
      }

      toast.success('Grading preset updated successfully');
      setShowUpdateModal(false);
      setSelectedPreset(null);
      setFormData({ name: '', grade_tag: '', subjects: [] });
      fetchGradingPresets();
    } catch (error: any) {
      console.error('Update error:', error);
      toast.error(error.message || 'Failed to update grading preset');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedPreset) return;
    setDeleting(true);
    try {
      await api.delete(`/api/school/academics/curricula/${curriculumId}/grading-presets/${selectedPreset.id}`);
      toast.success('Grading preset deleted successfully');
      setShowUpdateModal(false);
      setSelectedPreset(null);
      fetchGradingPresets();
    } catch (error) {
      toast.error('Failed to delete grading preset');
    } finally {
      setDeleting(false);
    }
  };

  const openUpdateModal = (preset: GradingPreset) => {
    setSelectedPreset(preset);
    // Extract subject IDs from preset_subjects
    const subjectIds = preset.preset_subjects?.map(ps => ps.subject) || [];
    setFormData({
      name: preset.name,
      grade_tag: preset.grade_tag ? preset.grade_tag.toString() : '',
      subjects: subjectIds
    });
    setShowUpdateModal(true);
  };

  const toggleSubject = (subjectId: number) => {
    setFormData(prev => {
      const newSubjects = prev.subjects.includes(subjectId)
        ? prev.subjects.filter(id => id !== subjectId)
        : [...prev.subjects, subjectId];
      console.log('Toggled subject:', subjectId, 'New subjects:', newSubjects);
      return {
        ...prev,
        subjects: newSubjects
      };
    });
  };

  return (
    <>
      <A4Container>
        <div className="space-y-6">
          {/* Header */}
          <div className="bg-[#D0E76A] rounded-lg border border-gray-200 py-3 px-6">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-gray-900">Grading Presets</h1>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add Grading Preset
                </button>
                <Link
                  href={`/school/academics/curricula/${curriculumId}`}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors text-sm bg-white"
                >
                  Go Back
                </Link>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="space-y-4">
            {gradingPresets.length === 0 ? (
              <div className="text-center py-12 text-gray-500 text-sm">
                No grading presets added yet. Click "Add Grading Preset" to create one.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-gray-200">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-2 px-3 text-xs font-bold text-gray-500 border border-gray-200">Name</th>
                        <th className="text-left py-2 px-3 text-xs font-bold text-gray-500 border border-gray-200">Subjects</th>
                        <th className="text-left py-2 px-3 text-xs font-bold text-gray-500 border border-gray-200">Status</th>
                        <th className="text-right py-2 px-3 text-xs font-bold text-gray-500 border border-gray-200">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {gradingPresets.map((preset) => (
                        <tr key={preset.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-3 border border-gray-200">
                            <p className="text-sm font-medium text-gray-900">{preset.name}</p>
                            <p className="text-xs text-gray-500 mt-0.5">
                              {preset.grade_tag_name ? `Tag: ${preset.grade_tag_name}` : 'Untagged'}
                            </p>
                          </td>
                          <td className="py-3 px-3 border border-gray-200">
                            <p className="text-sm text-gray-700">
                              {preset.subject_count ?? 0} {preset.subject_count !== 1 ? 'subjects' : 'subject'}
                            </p>
                          </td>
                          <td className="py-3 px-3 border border-gray-200">
                            {preset.status === 'complete' ? (
                              <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">
                                Complete
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-yellow-100 text-yellow-700">
                                Pending
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right border border-gray-200">
                            <button
                              onClick={() => router.push(`/school/academics/curricula/${curriculumId}/grading-presets/${preset.id}`)}
                              className="text-sm text-school-primary-navy hover:underline font-medium"
                            >
                              View
                            </button>
                            <span className="mx-2 text-gray-300">|</span>
                            <button
                              onClick={() => openUpdateModal(preset)}
                              className="text-sm text-school-primary-navy hover:underline font-medium"
                            >
                              Update
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 text-sm text-gray-600">
                  Showing 1 - {gradingPresets.length} of {gradingPresets.length}
                </div>
              </>
            )}
          </div>
        </div>
      </A4Container>

      {/* Add Grading Preset Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !adding && setShowAddModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-[#D0E76A] border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-900">Record Details</h2>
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
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                    placeholder="e.g., Primary Grading"
                    required
                  />
                </div>

                {/* Grade Tag */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Grade Tag
                  </label>
                  <select
                    value={formData.grade_tag}
                    onChange={(e) => setFormData({ ...formData, grade_tag: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                  >
                    <option value="">Untagged</option>
                    {gradeTags?.map((tag) => (
                      <option key={tag.id} value={tag.id}>
                        {tag.name}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    Select which grades this preset will use
                  </p>
                </div>

                {/* Subjects */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subjects <span className="text-red-500">*</span>
                  </label>
                  <div className="border border-gray-300 rounded-lg max-h-48 overflow-y-auto">
                    {subjects.length === 0 ? (
                      <div className="p-3 text-sm text-gray-500 text-center">
                        No subjects available
                      </div>
                    ) : (
                      <div className="p-2 space-y-1">
                        {subjects.map((subject) => (
                          <label
                            key={subject.id}
                            className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={formData.subjects.includes(subject.id)}
                              onChange={() => toggleSubject(subject.id)}
                              className="w-4 h-4 text-school-primary-navy border-gray-300 rounded focus:ring-2 focus:ring-school-primary-navy"
                            />
                            <span className="text-sm text-gray-900">{subject.name}</span>
                            <span className="text-xs text-gray-500">({subject.code})</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                  {formData.subjects.length > 0 && (
                    <p className="text-xs text-gray-500 mt-1">
                      {formData.subjects.length} subject{formData.subjects.length !== 1 ? 's' : ''} selected
                    </p>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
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

      {/* Update Grading Preset Modal - Right Side */}
      {showUpdateModal && selectedPreset && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !updating && !deleting && setShowUpdateModal(false)}
          ></div>

          <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-xl overflow-y-auto">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-[#D0E76A] border-b border-gray-200 sticky top-0">
              <h2 className="text-base font-semibold text-gray-900">Update Grading Preset</h2>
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
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    required
                  />
                </div>

                {/* Grade Tag */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Grade Tag
                  </label>
                  <select
                    value={formData.grade_tag}
                    onChange={(e) => setFormData({ ...formData, grade_tag: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                  >
                    <option value="">Untagged</option>
                    {gradeTags?.map((tag) => (
                      <option key={tag.id} value={tag.id}>
                        {tag.name}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    Select which grades this preset will use
                  </p>
                </div>

                {/* Subjects */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subjects <span className="text-red-500">*</span>
                  </label>
                  <div className="border border-gray-300 rounded-lg max-h-48 overflow-y-auto">
                    {subjects.length === 0 ? (
                      <div className="p-3 text-sm text-gray-500 text-center">
                        No subjects available
                      </div>
                    ) : (
                      <div className="p-2 space-y-1">
                        {subjects.map((subject) => (
                          <label
                            key={subject.id}
                            className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={formData.subjects.includes(subject.id)}
                              onChange={() => toggleSubject(subject.id)}
                              className="w-4 h-4 text-school-primary-navy border-gray-300 rounded focus:ring-2 focus:ring-school-primary-navy"
                            />
                            <span className="text-sm text-gray-900">{subject.name}</span>
                            <span className="text-xs text-gray-500">({subject.code})</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                  {formData.subjects.length > 0 && (
                    <p className="text-xs text-gray-500 mt-1">
                      {formData.subjects.length} subject{formData.subjects.length !== 1 ? 's' : ''} selected
                    </p>
                  )}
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
                    'Update Grading Preset'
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
