'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  BookOpen,
  Eye,
  Trash2,
  GraduationCap,
  FileText,
  AlertTriangle,
  ChevronDown,
  X
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import A4Container from '@/components/A4Container';
import { toast } from 'sonner';

interface Curriculum {
  id: number;
  name: string;
  code: string;
  branch_name: string;
  session_name: string;
  level_name: string;
  level_starts_from: number;
  level_ends_at: number;
  levels_count: number;
  subjects_count: number;
  is_active: boolean;
  created_at: string;
}

export default function CurriculaPage() {
  const router = useRouter();
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedCurriculum, setSelectedCurriculum] = useState<Curriculum | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showActionsMenu, setShowActionsMenu] = useState<number | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    session_name: 'term',
    level_name: 'grade',
    level_starts_from: 1,
    level_ends_at: 8,
  });

  useEffect(() => {
    fetchCurricula();
  }, []);

  const fetchCurricula = async () => {
    try {
      const data = await api.get<{ curricula: Curriculum[] }>('/api/school/academics/curricula');
      setCurricula(data.curricula);
    } catch (error) {
      toast.error('Failed to load curricula');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (curriculum: Curriculum) => {
    setShowActionsMenu(null);
    setSelectedCurriculum(curriculum);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedCurriculum) return;

    setDeleting(true);
    try {
      await api.delete(`/api/school/academics/curricula/${selectedCurriculum.id}`);
      toast.success('Curriculum deleted successfully');
      setShowDeleteModal(false);
      setSelectedCurriculum(null);
      fetchCurricula();
    } catch (error) {
      toast.error('Failed to delete curriculum');
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateCurriculum = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (formData.level_starts_from >= formData.level_ends_at) {
      toast.error('Starting level must be less than ending level');
      return;
    }

    setCreating(true);
    try {
      const response = await api.post<{ curriculum: Curriculum }>('/api/school/academics/curricula/create', formData);
      toast.success('Curriculum created successfully');
      setShowAddModal(false);
      // Reset form
      setFormData({
        name: '',
        code: '',
        session_name: 'term',
        level_name: 'grade',
        level_starts_from: 1,
        level_ends_at: 8,
      });
      // Navigate to curriculum detail page
      router.push(`/school/academics/curricula/${response.curriculum.id}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to create curriculum');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading curricula...</p>
          </div>
        </div>
      </A4Container>
    );
  }

  return (
    <> {/* <--- START: React Fragment to wrap all returned JSX elements */}
      <A4Container>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Curricula</h1>
              <p className="text-sm text-gray-600 mt-0.5">
                Manage your school's academic curricula and programs
              </p>
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
              style={{ backgroundColor: '#1E293B' }}
            >
              <Plus className="w-4 h-4" />
              Add Curriculum
            </button>
          </div>

          {/* Curricula Table */}
          {curricula.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                style={{ backgroundColor: '#D0E76A' }}
              >
                <BookOpen className="w-8 h-8 text-gray-800" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Curricula Yet</h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                Get started by creating your first curriculum. Define subjects, grades, and assessment types.
              </p>
              <button
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
                style={{ backgroundColor: '#1E293B' }}
              >
                <Plus className="w-4 h-4" />
                Create Your First Curriculum
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Curriculum
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Code
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Session
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Levels
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Subjects
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {curricula.map((curriculum) => (
                      <tr
                        key={curriculum.id}
                        onClick={() => router.push(`/school/academics/curricula/${curriculum.id}`)}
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
                              <p className="text-sm font-medium text-gray-900">{curriculum.name}</p>
                              <p className="text-xs text-gray-500">{curriculum.branch_name}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-gray-900 font-mono">{curriculum.code}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-gray-900 capitalize">{curriculum.session_name}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div>
                            <p className="text-sm text-gray-900">{curriculum.levels_count} Level{curriculum.levels_count !== 1 ? 's' : ''}</p>
                            <p className="text-xs text-gray-500">
                              {curriculum.level_name} {curriculum.level_starts_from} - {curriculum.level_ends_at}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-gray-900">{curriculum.subjects_count} Subject{curriculum.subjects_count !== 1 ? 's' : ''}</p>
                        </td>
                        <td className="px-4 py-3">
                          {curriculum.is_active ? (
                            <span className="px-2 py-1 text-xs font-medium rounded" style={{ backgroundColor: '#D0E76A', color: '#1F2937' }}>
                              Active
                            </span>
                          ) : (
                            <span className="px-2 py-1 text-xs font-medium rounded bg-gray-100 text-gray-700">
                              Inactive
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <div className="relative">
                            <button
                              onClick={() => setShowActionsMenu(showActionsMenu === curriculum.id ? null : curriculum.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors"
                              style={{ color: '#1E293B' }}
                            >
                              Actions
                              <ChevronDown className="w-4 h-4" />
                            </button>

                            {showActionsMenu === curriculum.id && (
                              <div className="absolute right-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                                <div className="p-1">
                                  <button
                                    onClick={() => handleDeleteClick(curriculum)}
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

      {/* Add Curriculum Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !creating && setShowAddModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="px-6 py-4" style={{ backgroundColor: '#D0E76A' }}>
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">Add Curriculum</h2>
                <button
                  type="button"
                  onClick={() => !creating && setShowAddModal(false)}
                  disabled={creating}
                  className="p-1 hover:bg-black/10 rounded-lg transition-colors disabled:opacity-50"
                >
                  <X className="w-5 h-5 text-gray-800" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleCreateCurriculum} className="flex-1 overflow-y-auto">
              <div className="p-6 space-y-4">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., 8-4-4 Primary, CBC, IGCSE"
                    required
                    disabled={creating}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D0E76A] focus:border-transparent disabled:opacity-50"
                  />
                </div>

                {/* Code */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="e.g., 844-PRI, CBC-001"
                    required
                    disabled={creating}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D0E76A] focus:border-transparent disabled:opacity-50"
                  />
                </div>

                {/* Session Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Session Name <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.session_name}
                    onChange={(e) => setFormData({ ...formData, session_name: e.target.value })}
                    required
                    disabled={creating}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D0E76A] focus:border-transparent disabled:opacity-50"
                  >
                    <option value="term">Term</option>
                    <option value="trimester">Trimester</option>
                    <option value="semester">Semester</option>
                  </select>
                </div>

                {/* Level Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Level Name <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.level_name}
                    onChange={(e) => setFormData({ ...formData, level_name: e.target.value })}
                    required
                    disabled={creating}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D0E76A] focus:border-transparent disabled:opacity-50"
                  >
                    <option value="form">Form</option>
                    <option value="grade">Grade</option>
                    <option value="level">Level</option>
                    <option value="standard">Standard</option>
                    <option value="year">Year</option>
                  </select>
                </div>

                {/* Level Starts From */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Level Starts From <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.level_starts_from}
                    onChange={(e) => setFormData({ ...formData, level_starts_from: parseInt(e.target.value) })}
                    required
                    disabled={creating}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D0E76A] focus:border-transparent disabled:opacity-50"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                      <option key={num} value={num}>{num}</option>
                    ))}
                  </select>
                </div>

                {/* Level Ends At */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Level Ends At <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.level_ends_at}
                    onChange={(e) => setFormData({ ...formData, level_ends_at: parseInt(e.target.value) })}
                    required
                    disabled={creating}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D0E76A] focus:border-transparent disabled:opacity-50"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((num) => (
                      <option key={num} value={num}>{num}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  disabled={creating}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                  style={{ backgroundColor: '#1E293B' }}
                >
                  {creating ? (
                    <>
                      <div className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Creating...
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

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !deleting && setShowDeleteModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-4 py-3 flex items-center justify-between bg-red-50 border-b border-red-100"
            >
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-red-100 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                </div>
                <h2 className="text-base font-semibold text-gray-900">Delete Curriculum?</h2>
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
                You are about to delete <strong>{selectedCurriculum?.name}</strong>. This action will:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-600 pl-2">
                <li>Remove all associated levels and subjects</li>
                <li>Affect classrooms using this curriculum</li>
                <li>Remove all grading presets and assessment types</li>
              </ul>
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm font-semibold text-red-900">
                  This action cannot be undone. Are you sure you want to proceed?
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
    </> // <--- END: React Fragment
  );
}