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

interface AssessmentType {
  id: number;
  name: string;
  abbreviation: string;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export default function CurriculumAssessmentTypesPage() {
  const router = useRouter();
  const params = useParams();
  const curriculumId = params.id as string;

  const [assessmentTypes, setAssessmentTypes] = useState<AssessmentType[]>();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [selectedAssessmentType, setSelectedAssessmentType] = useState<AssessmentType | null>(null);
  const [adding, setAdding] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    abbreviation: '',
    is_featured: false
  });

  useEffect(() => {
    fetchAssessmentTypes();
  }, [curriculumId]);

  const fetchAssessmentTypes = async () => {
    try {
      const data = await api.get<{ assessment_types: AssessmentType[] }>(
        `/api/school/academics/curricula/${curriculumId}/assessment-types`
      );
      setAssessmentTypes(data.assessment_types);
    } catch (error) {
      console.error('Failed to load assessment types');
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.abbreviation) {
      toast.error('Name and Abbreviation are required');
      return;
    }
    setAdding(true);
    try {
      await api.post(`/api/school/academics/curricula/${curriculumId}/assessment-types/create`, formData);
      toast.success('Assessment type added successfully');
      setShowAddModal(false);
      setFormData({ name: '', abbreviation: '', is_featured: false });
      fetchAssessmentTypes();
    } catch (error) {
      toast.error('Failed to add assessment type');
    } finally {
      setAdding(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssessmentType || !formData.name || !formData.abbreviation) {
      toast.error('Name and Abbreviation are required');
      return;
    }
    setUpdating(true);
    try {
      await api.patch(`/api/school/academics/curricula/${curriculumId}/assessment-types/${selectedAssessmentType.id}`, formData);
      toast.success('Assessment type updated successfully');
      setShowUpdateModal(false);
      setSelectedAssessmentType(null);
      fetchAssessmentTypes();
    } catch (error) {
      toast.error('Failed to update assessment type');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedAssessmentType) return;
    setDeleting(true);
    try {
      await api.delete(`/api/school/academics/curricula/${curriculumId}/assessment-types/${selectedAssessmentType.id}`);
      toast.success('Assessment type deleted successfully');
      setShowUpdateModal(false);
      setSelectedAssessmentType(null);
      fetchAssessmentTypes();
    } catch (error) {
      toast.error('Failed to delete assessment type');
    } finally {
      setDeleting(false);
    }
  };

  const openUpdateModal = (assessmentType: AssessmentType) => {
    setSelectedAssessmentType(assessmentType);
    setFormData({
      name: assessmentType.name,
      abbreviation: assessmentType.abbreviation,
      is_featured: assessmentType.is_featured
    });
    setShowUpdateModal(true);
  };

  return (
    <>
      <A4Container>
        <div className="space-y-6">
        {/* Header */}
        <div className="bg-[#D0E76A] rounded-lg border border-gray-200 py-3 px-6">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-gray-900">Assessment Types</h1>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
              >
                <Plus className="w-4 h-4" />
                Add Assessment Type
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
          {assessmentTypes?.length === 0 ? (
            <div className="text-center py-12 text-gray-500 text-sm">
              No assessment types added yet. Click "Add Assessment Type" to create one.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-gray-200">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-500 border border-gray-200">Name</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-500 border border-gray-200">Abbreviation</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-500 border border-gray-200">Featured</th>
                      <th className="text-right py-2 px-3 text-xs font-bold text-gray-500 border border-gray-200">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assessmentTypes?.map((assessmentType) => (
                      <tr key={assessmentType.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-3 border border-gray-200">
                          <p className="text-sm font-medium text-gray-900">{assessmentType.name}</p>
                        </td>
                        <td className="py-3 px-3 border border-gray-200">
                          <p className="text-sm text-gray-700">{assessmentType.abbreviation}</p>
                        </td>
                        <td className="py-3 px-3 border border-gray-200">
                          {assessmentType.is_featured ? (
                            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-[#D0E76A] text-gray-900">
                              Yes
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-gray-200 text-gray-700">
                              No
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right border border-gray-200">
                          <button
                            onClick={() => openUpdateModal(assessmentType)}
                            className="text-sm text-school-primary-navy hover:underline font-medium"
                          >
                            Update
                          </button>
                          <span className="mx-2 text-gray-300">|</span>
                          <button
                            onClick={() => openUpdateModal(assessmentType)}
                            className="text-sm text-school-primary-navy hover:underline font-medium"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 text-sm text-gray-600">
                Showing 1 - {assessmentTypes?.length || 0} of {assessmentTypes?.length || 0}
              </div>
            </>
          )}
        </div>
      </div>
      </A4Container>

      {/* Add Assessment Type Modal */}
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
                    placeholder="e.g., Continuous Assessment"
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
                    value={formData.abbreviation}
                    onChange={(e) => setFormData({ ...formData, abbreviation: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                    placeholder="e.g., CA"
                    required
                  />
                </div>

                {/* Featured */}
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="add-featured"
                    checked={formData.is_featured}
                    onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                    className="w-4 h-4 text-school-primary-navy border-gray-300 rounded focus:ring-2 focus:ring-school-primary-navy"
                  />
                  <label htmlFor="add-featured" className="text-sm font-medium text-gray-700">
                    Featured
                  </label>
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

      {/* Update Assessment Type Modal - Right Side */}
      {showUpdateModal && selectedAssessmentType && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !updating && !deleting && setShowUpdateModal(false)}
          ></div>

          <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-xl overflow-y-auto">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-[#D0E76A] border-b border-gray-200 sticky top-0">
              <h2 className="text-base font-semibold text-gray-900">Update Assessment Type</h2>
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

                {/* Abbreviation */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Abbreviation <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.abbreviation}
                    onChange={(e) => setFormData({ ...formData, abbreviation: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    required
                  />
                </div>

                {/* Featured */}
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="update-featured"
                    checked={formData.is_featured}
                    onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                    className="w-4 h-4 text-school-primary-navy border-gray-300 rounded focus:ring-2 focus:ring-school-primary-navy"
                  />
                  <label htmlFor="update-featured" className="text-sm font-medium text-gray-700">
                    Featured
                  </label>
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
                    'Update Assessment Type'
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
