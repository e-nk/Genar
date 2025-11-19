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

interface Subject {
  id: number;
  name: string;
  abbreviation: string;
  code: string;
  created_at: string;
  updated_at: string;
}

export default function CurriculumSubjectsPage() {
  const router = useRouter();
  const params = useParams();
  const curriculumId = params.id as string;

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [showAddSubjectModal, setShowAddSubjectModal] = useState(false);
  const [showUpdateSubjectModal, setShowUpdateSubjectModal] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [addingSubject, setAddingSubject] = useState(false);
  const [updatingSubject, setUpdatingSubject] = useState(false);
  const [deletingSubject, setDeletingSubject] = useState(false);
  const [subjectFormData, setSubjectFormData] = useState({
    name: '',
    abbreviation: '',
    code: ''
  });

  useEffect(() => {
    fetchSubjects();
  }, [curriculumId]);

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

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectFormData.name || !subjectFormData.abbreviation || !subjectFormData.code) {
      toast.error('All fields are required');
      return;
    }
    setAddingSubject(true);
    try {
      await api.post(`/api/school/academics/curricula/${curriculumId}/subjects/create`, subjectFormData);
      toast.success('Subject added successfully');
      setShowAddSubjectModal(false);
      setSubjectFormData({ name: '', abbreviation: '', code: '' });
      fetchSubjects();
    } catch (error) {
      toast.error('Failed to add subject');
    } finally {
      setAddingSubject(false);
    }
  };

  const handleUpdateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubject || !subjectFormData.name || !subjectFormData.abbreviation || !subjectFormData.code) {
      toast.error('All fields are required');
      return;
    }
    setUpdatingSubject(true);
    try {
      await api.patch(`/api/school/academics/curricula/${curriculumId}/subjects/${selectedSubject.id}`, subjectFormData);
      toast.success('Subject updated successfully');
      setShowUpdateSubjectModal(false);
      setSelectedSubject(null);
      fetchSubjects();
    } catch (error) {
      toast.error('Failed to update subject');
    } finally {
      setUpdatingSubject(false);
    }
  };

  const handleDeleteSubject = async () => {
    if (!selectedSubject) return;
    setDeletingSubject(true);
    try {
      await api.delete(`/api/school/academics/curricula/${curriculumId}/subjects/${selectedSubject.id}`);
      toast.success('Subject deleted successfully');
      setShowUpdateSubjectModal(false);
      setSelectedSubject(null);
      fetchSubjects();
    } catch (error) {
      toast.error('Failed to delete subject');
    } finally {
      setDeletingSubject(false);
    }
  };

  const openUpdateSubjectModal = (subject: Subject) => {
    setSelectedSubject(subject);
    setSubjectFormData({
      name: subject.name,
      abbreviation: subject.abbreviation,
      code: subject.code
    });
    setShowUpdateSubjectModal(true);
  };

  return (
		<>
    <A4Container>
        <div className="space-y-6">
          {/* Header */}
          <div className="bg-[#D0E76A] rounded-lg border border-gray-200 py-3 px-6">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-gray-900">Subjects</h1>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowAddSubjectModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add Subject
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
                {subjects.length === 0 ? (
                  <div className="text-center py-12 text-gray-500 text-sm">
                    No subjects added yet. Click "Add Subject" to create one.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse border border-gray-200">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-2 px-3 text-xs font-bold text-gray-500 border border-gray-200">Name</th>
                          <th className="text-left py-2 px-3 text-xs font-bold text-gray-500 border border-gray-200">Abbreviation</th>
                          <th className="text-left py-2 px-3 text-xs font-bold text-gray-500 border border-gray-200">Code</th>
                          <th className="text-right py-2 px-3 text-xs font-bold text-gray-500 border border-gray-200">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {subjects.map((subject) => (
                          <tr key={subject.id} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-3 px-3 border border-gray-200">
                              <p className="text-sm font-medium text-gray-900">{subject.name}</p>
                            </td>
                            <td className="py-3 px-3 border border-gray-200">
                              <p className="text-sm text-gray-700">{subject.abbreviation}</p>
                            </td>
                            <td className="py-3 px-3 border border-gray-200">
                              <p className="text-sm text-gray-700">{subject.code}</p>
                            </td>
                            <td className="py-3 px-3 text-right border border-gray-200">
                              <button
                                onClick={() => openUpdateSubjectModal(subject)}
                                className="text-sm text-school-primary-navy hover:underline font-medium"
                              >
                                Update
                              </button>
                              <span className="mx-2 text-gray-300">|</span>
                              <button
                                onClick={() => openUpdateSubjectModal(subject)}
                                className="text-sm text-school-primary-navy hover:underline font-medium"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {/* Pagination Footer */}
                    <div className="mt-4 text-sm text-gray-600">
                      Showing 1 - {subjects.length} of {subjects.length}
                    </div>
                  </div>
                )}
              </div>
            </div>
        </div>
      </div>
    </A4Container>

    {/* Add Subject Modal */}
      {showAddSubjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !addingSubject && setShowAddSubjectModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-[#D0E76A] border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-900">Record Details</h2>
              <button
                type="button"
                onClick={() => !addingSubject && setShowAddSubjectModal(false)}
                disabled={addingSubject}
                className="p-1 hover:bg-[#C0D75A] rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddSubject}>
              <div className="p-4 space-y-3">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={subjectFormData.name}
                    onChange={(e) => setSubjectFormData({ ...subjectFormData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                    placeholder="e.g., Mathematics"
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
                    value={subjectFormData.abbreviation}
                    onChange={(e) => setSubjectFormData({ ...subjectFormData, abbreviation: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                    placeholder="e.g., MATH"
                    required
                  />
                </div>

                {/* Code */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={subjectFormData.code}
                    onChange={(e) => setSubjectFormData({ ...subjectFormData, code: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy text-sm"
                    placeholder="e.g., MTH101"
                    required
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddSubjectModal(false)}
                  disabled={addingSubject}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingSubject}
                  className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 bg-school-primary-navy"
                >
                  {addingSubject ? (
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

      {/* Update Subject Modal - Right Side */}
      {showUpdateSubjectModal && selectedSubject && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !updatingSubject && !deletingSubject && setShowUpdateSubjectModal(false)}
          ></div>

          <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-xl overflow-y-auto">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-[#D0E76A] border-b border-gray-200 sticky top-0">
              <h2 className="text-base font-semibold text-gray-900">Update Subject</h2>
              <button
                type="button"
                onClick={() => !updatingSubject && !deletingSubject && setShowUpdateSubjectModal(false)}
                disabled={updatingSubject || deletingSubject}
                className="p-1 hover:bg-[#C0D75A] rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleUpdateSubject}>
              <div className="p-4 space-y-4">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={subjectFormData.name}
                    onChange={(e) => setSubjectFormData({ ...subjectFormData, name: e.target.value })}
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
                    value={subjectFormData.abbreviation}
                    onChange={(e) => setSubjectFormData({ ...subjectFormData, abbreviation: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                    required
                  />
                </div>

                {/* Code */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={subjectFormData.code}
                    onChange={(e) => setSubjectFormData({ ...subjectFormData, code: e.target.value })}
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
                  onClick={handleDeleteSubject}
                  disabled={updatingSubject || deletingSubject}
                  className="flex items-center gap-2 text-red-600 hover:text-red-700 text-sm disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{deletingSubject ? 'Deleting...' : 'Delete'}</span>
                </button>
              </div>

              {/* Footer */}
              <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowUpdateSubjectModal(false)}
                  disabled={updatingSubject || deletingSubject}
                  className="px-4 py-2 bg-[#98C1D9] hover:bg-[#88B1C9] text-gray-900 rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingSubject || deletingSubject}
                  className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 bg-school-primary-navy"
                >
                  {updatingSubject ? (
                    <>
                      <div className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Updating...
                    </>
                  ) : (
                    'Update Subject'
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
