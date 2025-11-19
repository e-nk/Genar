'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  X,
  Trash2,
  Plus,
	Tag
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';

interface Grade {
  id: number;
  name: string;
  abbreviation: string;
  points: number;
  tag?: number;
  created_at: string;
  updated_at: string;
}

interface GradeTag {
  id: number;
  name: string;
  grade_count: number;
}

export default function CurriculumGradesPage() {
  const router = useRouter();
  const params = useParams();
  const curriculumId = params.id as string;

  const [grades, setGrades] = useState<Grade[]>();
  const [gradeTags, setGradeTags] = useState<GradeTag[]>();
  const [showAddGradeModal, setShowAddGradeModal] = useState(false);
  const [showUpdateGradeModal, setShowUpdateGradeModal] = useState(false);
  const [showAddTagModal, setShowAddTagModal] = useState(false);
  const [selectedGrade, setSelectedGrade] = useState<Grade | null>(null);
  const [addingGrade, setAddingGrade] = useState(false);
  const [updatingGrade, setUpdatingGrade] = useState(false);
  const [deletingGrade, setDeletingGrade] = useState(false);
  const [addingTag, setAddingTag] = useState(false);
  const [gradeFormData, setGradeFormData] = useState({
    name: '',
    abbreviation: '',
    points: '',
    tag: ''
  });
  const [tagFormData, setTagFormData] = useState({
    name: ''
  });

  // Calculate untagged count from grades array
  const untaggedCount = grades?.filter(grade => !grade.tag || grade.tag === null).length || 0;

  useEffect(() => {
    fetchGrades();
    fetchGradeTags();
  }, [curriculumId]);

  const fetchGrades = async () => {
    try {
      const data = await api.get<{ grades: Grade[] }>(
        `/api/school/academics/curricula/${curriculumId}/grades`
      );
      setGrades(data.grades);
    } catch (error) {
      console.error('Failed to load grades');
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

  const handleAddGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradeFormData.name || !gradeFormData.abbreviation || !gradeFormData.points) {
      toast.error('Name, Abbreviation, and Points are required');
      return;
    }
    setAddingGrade(true);
    try {
      const payload: any = {
        name: gradeFormData.name,
        abbreviation: gradeFormData.abbreviation,
        points: parseFloat(gradeFormData.points)
      };
      if (gradeFormData.tag) {
        payload.tag = gradeFormData.tag === 'untagged' ? null : parseInt(gradeFormData.tag);
      }
      await api.post(`/api/school/academics/curricula/${curriculumId}/grades/create`, payload);
      toast.success('Grade added successfully');
      setShowAddGradeModal(false);
      setGradeFormData({ name: '', abbreviation: '', points: '', tag: '' });
      fetchGrades();
      fetchGradeTags();
    } catch (error) {
      toast.error('Failed to add grade');
    } finally {
      setAddingGrade(false);
    }
  };

  const handleUpdateGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGrade || !gradeFormData.name || !gradeFormData.abbreviation || !gradeFormData.points) {
      toast.error('Name, Abbreviation, and Points are required');
      return;
    }
    setUpdatingGrade(true);
    try {
      const payload: any = {
        name: gradeFormData.name,
        abbreviation: gradeFormData.abbreviation,
        points: parseFloat(gradeFormData.points)
      };
      if (gradeFormData.tag) {
        payload.tag = gradeFormData.tag === 'untagged' ? null : parseInt(gradeFormData.tag);
      }
      await api.patch(`/api/school/academics/curricula/${curriculumId}/grades/${selectedGrade.id}`, payload);
      toast.success('Grade updated successfully');
      setShowUpdateGradeModal(false);
      setSelectedGrade(null);
      fetchGrades();
      fetchGradeTags();
    } catch (error) {
      toast.error('Failed to update grade');
    } finally {
      setUpdatingGrade(false);
    }
  };

  const handleDeleteGrade = async () => {
    if (!selectedGrade) return;
    setDeletingGrade(true);
    try {
      await api.delete(`/api/school/academics/curricula/${curriculumId}/grades/${selectedGrade.id}`);
      toast.success('Grade deleted successfully');
      setShowUpdateGradeModal(false);
      setSelectedGrade(null);
      fetchGrades();
      fetchGradeTags();
    } catch (error) {
      toast.error('Failed to delete grade');
    } finally {
      setDeletingGrade(false);
    }
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagFormData.name) {
      toast.error('Tag name is required');
      return;
    }
    setAddingTag(true);
    try {
      await api.post(`/api/school/academics/curricula/${curriculumId}/grade-tags/create`, tagFormData);
      toast.success('Tag added successfully');
      setShowAddTagModal(false);
      setTagFormData({ name: '' });
      fetchGradeTags();
    } catch (error) {
      toast.error('Failed to add tag');
    } finally {
      setAddingTag(false);
    }
  };

  const openUpdateGradeModal = (grade: Grade) => {
    setSelectedGrade(grade);
    setGradeFormData({
      name: grade.name,
      abbreviation: grade.abbreviation,
      points: grade.points.toString(),
      tag: grade.tag ? grade.tag.toString() : ''
    });
    setShowUpdateGradeModal(true);
  };

  return (
    <>
      <A4Container>
        <div className="space-y-6">
          {/* Header */}
          <div className="bg-[#D0E76A] rounded-lg border border-gray-200 py-3 px-6">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-gray-900">Grades</h1>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowAddGradeModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add Grade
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
          <div className="flex gap-6">
            <div className="flex-1">
              <div className="space-y-4">
                {!grades || grades.length === 0 ? (
                  <div className="text-center py-12 text-gray-500 text-sm">
                    No grades added yet. Click "Add Grade" to create one.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse border border-gray-200">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Name</th>
                          <th className="text-left py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Abbreviation</th>
                          <th className="text-left py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Points</th>
                          <th className="text-right py-1.5 px-2 text-xs font-bold text-gray-500 border border-gray-200">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {grades?.map((grade) => (
                          <tr key={grade.id} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-2 px-2 border border-gray-200">
                              <p className="text-sm font-medium text-gray-900">{grade.name}</p>
                            </td>
                            <td className="py-2 px-2 border border-gray-200">
                              <p className="text-sm text-gray-700">{grade.abbreviation}</p>
                            </td>
                            <td className="py-2 px-2 border border-gray-200">
                              <p className="text-sm text-gray-700">{grade.points}</p>
                            </td>
                            <td className="py-2 px-2 text-right border border-gray-200">
                              <button
                                onClick={() => openUpdateGradeModal(grade)}
                                className="text-sm text-school-primary-navy hover:underline font-medium"
                              >
                                Update
                              </button>
                              <span className="mx-2 text-gray-300">|</span>
                              <button
                                onClick={() => openUpdateGradeModal(grade)}
                                className="text-sm text-school-primary-navy hover:underline font-medium"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="mt-4 text-sm text-gray-600">
                      Showing 1 - {grades?.length || 0} of {grades?.length || 0}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Side - Tags Card */}
            <div className="w-64 flex-shrink-0">
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                {/* Header */}
                <div className="px-3 py-2 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-gray-900">Tags</h3>
                  <button
                    onClick={() => setShowAddTagModal(true)}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-[#D0E76A] hover:bg-[#C0D75A] text-gray-900 rounded text-xs font-medium transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    Add Tag
                  </button>
                </div>

                {/* Tags List */}
                <div className="p-2">
                  {/* Untagged */}
                  <div className="flex items-center justify-between p-2 hover:bg-gray-50 rounded cursor-pointer">
                    <span className="flex items-center gap-1 text-xs text-gray-700">
											<Tag className="w-3 h-3" />
											Untagged
										</span>
                    <span className="text-xs font-medium text-gray-900 bg-gray-100 px-2 py-0.5 rounded">
                      {untaggedCount}
                    </span>
                  </div>

                  {/* Custom Tags */}
                  {gradeTags?.map((tag) => (
                    <div
                      key={tag.id}
                      className="flex items-center justify-between p-2 hover:bg-gray-50 rounded cursor-pointer"
                    >
                      <span className="text-xs text-gray-700">{tag.name}</span>
                      <span className="text-xs font-medium text-gray-900 bg-gray-100 px-2 py-0.5 rounded">
                        {tag.grade_count}
                      </span>
                    </div>
                  ))}

                  {(!gradeTags || gradeTags.length === 0) && (
                    <div className="text-center py-4 text-gray-400 text-xs">
                      No custom tags yet
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </A4Container>

      {/* Add Grade Modal */}
      {showAddGradeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !addingGrade && setShowAddGradeModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-[#D0E76A] border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-900">Record Details</h2>
              <button
                type="button"
                onClick={() => !addingGrade && setShowAddGradeModal(false)}
                disabled={addingGrade}
                className="p-1 hover:bg-[#C0D75A] rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddGrade}>
              <div className="p-4 space-y-3">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={gradeFormData.name}
                    onChange={(e) => setGradeFormData({ ...gradeFormData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                    placeholder="e.g., Excellent"
                    required
                  />
                </div>

                {/* Abbreviation */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Abbreviation <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={gradeFormData.abbreviation}
                    onChange={(e) => setGradeFormData({ ...gradeFormData, abbreviation: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                    placeholder="e.g., A"
                    required
                  />
                </div>

                {/* Points */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Points <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={gradeFormData.points}
                    onChange={(e) => setGradeFormData({ ...gradeFormData, points: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                    placeholder="e.g., 4.0"
                    required
                  />
                </div>

                {/* Tag */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tag
                  </label>
                  <select
                    value={gradeFormData.tag}
                    onChange={(e) => setGradeFormData({ ...gradeFormData, tag: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                  >
                    <option value="">Select tag</option>
                    <option value="untagged">Untagged</option>
                    {gradeTags?.map((tag) => (
                      <option key={tag.id} value={tag.id}>
                        {tag.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Footer */}
              <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddGradeModal(false)}
                  disabled={addingGrade}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingGrade}
                  className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 bg-school-primary-navy"
                >
                  {addingGrade ? (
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

      {/* Update Grade Modal - Right Side */}
      {showUpdateGradeModal && selectedGrade && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !updatingGrade && !deletingGrade && setShowUpdateGradeModal(false)}
          ></div>

          <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-xl overflow-y-auto">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-[#D0E76A] border-b border-gray-200 sticky top-0">
              <h2 className="text-base font-semibold text-gray-900">Update Grade</h2>
              <button
                type="button"
                onClick={() => !updatingGrade && !deletingGrade && setShowUpdateGradeModal(false)}
                disabled={updatingGrade || deletingGrade}
                className="p-1 hover:bg-[#C0D75A] rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleUpdateGrade}>
              <div className="p-4 space-y-4">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={gradeFormData.name}
                    onChange={(e) => setGradeFormData({ ...gradeFormData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    required
                  />
                </div>

                {/* Abbreviation */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Abbreviation <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={gradeFormData.abbreviation}
                    onChange={(e) => setGradeFormData({ ...gradeFormData, abbreviation: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    required
                  />
                </div>

                {/* Points */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Points <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={gradeFormData.points}
                    onChange={(e) => setGradeFormData({ ...gradeFormData, points: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    required
                  />
                </div>

                {/* Tag */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tag
                  </label>
                  <select
                    value={gradeFormData.tag}
                    onChange={(e) => setGradeFormData({ ...gradeFormData, tag: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                  >
                    <option value="">Select tag</option>
                    <option value="untagged">Untagged</option>
                    {gradeTags?.map((tag) => (
                      <option key={tag.id} value={tag.id}>
                        {tag.name}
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
                  onClick={handleDeleteGrade}
                  disabled={updatingGrade || deletingGrade}
                  className="flex items-center gap-2 text-red-600 hover:text-red-700 text-sm disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{deletingGrade ? 'Deleting...' : 'Delete'}</span>
                </button>
              </div>

              {/* Footer */}
              <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowUpdateGradeModal(false)}
                  disabled={updatingGrade || deletingGrade}
                  className="px-4 py-2 bg-[#98C1D9] hover:bg-[#88B1C9] text-gray-900 rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingGrade || deletingGrade}
                  className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 bg-school-primary-navy"
                >
                  {updatingGrade ? (
                    <>
                      <div className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Updating...
                    </>
                  ) : (
                    'Update Grade'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Tag Modal */}
      {showAddTagModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !addingTag && setShowAddTagModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-[#D0E76A] border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-900">Add Tag</h2>
              <button
                type="button"
                onClick={() => !addingTag && setShowAddTagModal(false)}
                disabled={addingTag}
                className="p-1 hover:bg-[#C0D75A] rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddTag}>
              <div className="p-4 space-y-3">
                {/* Tag Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tag Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={tagFormData.name}
                    onChange={(e) => setTagFormData({ ...tagFormData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                    placeholder="e.g., Letter Grades"
                    required
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddTagModal(false)}
                  disabled={addingTag}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingTag}
                  className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 bg-school-primary-navy"
                >
                  {addingTag ? (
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
    </>
  );
}
