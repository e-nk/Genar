'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Calendar,
  GraduationCap,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';
import { toast } from 'sonner';

interface AcademicYear {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  is_active: boolean;
  branch: number;
  branch_name: string;
  curriculum: number | null;
  curriculum_name: string | null;
  curriculum_code: string | null;
}

interface Curriculum {
  id: number;
  name: string;
  code: string;
  session_name: string;
}

export default function AcademicYearsPage() {
  const router = useRouter();
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [yearToDelete, setYearToDelete] = useState<AcademicYear | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showActionsMenu, setShowActionsMenu] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    curriculum: '',
    start_date: '',
    is_current: false,
    is_active: true,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [yearsData, curriculaData] = await Promise.all([
        api.get<{ academic_years: AcademicYear[] }>('/api/school/academics/academic-years'),
        api.get<{ curricula: Curriculum[] }>('/api/school/academics/curricula'),
      ]);
      setYears(yearsData.academic_years);
      setCurricula(curriculaData.curricula);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setFormData({
      curriculum: '',
      start_date: '',
      is_current: false,
      is_active: true,
    });
    setShowCreateModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.curriculum || !formData.start_date) {
      toast.error('Please select curriculum and start date');
      return;
    }

    try {
      setSubmitting(true);
      await api.post('/api/school/academics/academic-years/create', formData);
      toast.success('Academic year created successfully');
      setShowCreateModal(false);
      fetchData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create academic year');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = (year: AcademicYear) => {
    setShowActionsMenu(null);
    setYearToDelete(year);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!yearToDelete) return;

    setDeleting(true);
    try {
      await api.delete(`/api/school/academics/academic-years/${yearToDelete.id}`);
      toast.success('Academic year deleted successfully');
      setShowDeleteModal(false);
      setYearToDelete(null);
      fetchData();
    } catch (error: any) {
      const errorMessage = error.error || error.message || 'Failed to delete academic year';
      toast.error(errorMessage);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading academic years...</p>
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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Academic Years</h1>
              <p className="text-sm text-gray-600 mt-0.5">
                Manage academic years and sessions
              </p>
            </div>
            <button
              onClick={handleCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
              style={{ backgroundColor: '#1E293B' }}
            >
              <Plus className="w-4 h-4" />
              Add Academic Year
            </button>
          </div>

          {/* Academic Years Table */}
          {years.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                style={{ backgroundColor: '#D0E76A' }}
              >
                <Calendar className="w-8 h-8 text-gray-800" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Academic Years Yet</h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                Create your first academic year to get started
              </p>
              <button
                onClick={handleCreate}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
                style={{ backgroundColor: '#1E293B' }}
              >
                <Plus className="w-4 h-4" />
                Create Your First Year
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Academic Year
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Start Date
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        End Date
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {years.map((year) => (
                      <tr
                        key={year.id}
                        onClick={() => router.push(`/school/academics/academic-years/${year.id}`)}
                        className="hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div
                              className="p-2 rounded-lg flex-shrink-0"
                              style={{ backgroundColor: '#D0E76A' }}
                            >
                              <GraduationCap className="w-4 h-4 text-gray-800" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-medium text-gray-900">{year.name}</p>
                                {year.is_current && (
                                  <span
                                    className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full"
                                    style={{ backgroundColor: '#4ade80', color: '#166534' }}
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    Current
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-gray-500">
                                {year.curriculum_name ? `${year.curriculum_name} (${year.curriculum_code})` : 'No curriculum'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div>
                            <p className="text-sm text-gray-900">
                              {new Date(year.start_date).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </p>
                            <p className="text-xs text-gray-500">
                              {year.is_active ? (
                                <span className="px-2 py-0.5 rounded" style={{ backgroundColor: '#D0E76A', color: '#1F2937' }}>
                                  Active
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded bg-gray-100">Inactive</span>
                              )}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-gray-900">
                            {new Date(year.end_date).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            })}
                          </p>
                        </td>
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <div className="relative">
                            <button
                              onClick={() => setShowActionsMenu(showActionsMenu === year.id ? null : year.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors"
                              style={{ color: '#1E293B' }}
                            >
                              Actions
                              <ChevronDown className="w-4 h-4" />
                            </button>

                            {showActionsMenu === year.id && (
                              <div className="absolute right-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                                <div className="p-1">
                                  <button
                                    onClick={() => handleDeleteClick(year)}
                                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-red-50 transition-colors text-left text-sm text-red-600"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </A4Container>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowCreateModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Create Academic Year</h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Curriculum *
                </label>
                <select
                  value={formData.curriculum}
                  onChange={(e) => setFormData({ ...formData, curriculum: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2"
                  style={{ focusRingColor: '#D0E76A' }}
                  required
                >
                  <option value="">Select curriculum</option>
                  {curricula.map((curriculum) => (
                    <option key={curriculum.id} value={curriculum.id}>
                      {curriculum.name} ({curriculum.code})
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  The academic year name and end date will be auto-generated
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Start Date *
                </label>
                <input
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-school-primary-green"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  End date will be exactly 1 year from start date
                </p>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="is_current"
                  checked={formData.is_current}
                  onChange={(e) => setFormData({ ...formData, is_current: e.target.checked })}
                  className="w-3.5 h-3.5 text-school-primary-green focus:ring-school-primary-green border-gray-300 rounded"
                />
                <label htmlFor="is_current" className="text-xs font-medium text-gray-700">
                  Set as Current Academic Year
                </label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-3.5 h-3.5 text-school-primary-green focus:ring-school-primary-green border-gray-300 rounded"
                />
                <label htmlFor="is_active" className="text-xs font-medium text-gray-700">
                  Active
                </label>
              </div>

              {/* Footer */}
              <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  disabled={submitting}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                  style={{ backgroundColor: '#1E293B' }}
                >
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !deleting && setShowDeleteModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-red-50 border-b border-red-100">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-red-100 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                </div>
                <h2 className="text-base font-semibold text-gray-900">Delete Academic Year?</h2>
              </div>
              <button
                type="button"
                onClick={() => !deleting && setShowDeleteModal(false)}
                disabled={deleting}
                className="p-1 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <p className="text-sm text-gray-700">
                You are about to delete <strong>{yearToDelete?.name}</strong> {yearToDelete?.curriculum_name && `(${yearToDelete.curriculum_name})`}.
              </p>
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm font-semibold text-red-900">
                  All data associated will be lost. This action cannot be undone.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 bg-red-600"
              >
                {deleting ? (
                  <>
                    <div className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="inline-block w-4 h-4 mr-2" />
                    Yes, Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
