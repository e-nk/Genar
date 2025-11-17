'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  Edit,
  ChevronDown,
  ThumbsUp,
  CheckCircle2,
  Calendar,
  Plus,
  X,
  Trash2,
  AlertTriangle,
  BookOpen,
  GraduationCap,
  Building2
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
  curriculum: number | null;
  curriculum_name: string | null;
  curriculum_code: string | null;
  branch_name: string | null;
  created_at: string;
  updated_at: string;
}

interface Curriculum {
  id: number;
  name: string;
  code: string;
  session_name: string;
}

interface Term {
  id: number;
  name: string;
  abbreviation: string;
  term_number: number;
  start_date: string;
  end_date: string;
  is_current: boolean;
  is_active: boolean;
  created_at: string;
}

export default function AcademicYearDetailPage() {
  const router = useRouter();
  const params = useParams();
  const yearId = params.id as string;

  const [year, setYear] = useState<AcademicYear | null>(null);
  const [curriculum, setCurriculum] = useState<Curriculum | null>(null);
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [terms, setTerms] = useState<Term[]>([]);
  const [loading, setLoading] = useState(true);
  const [showActionsMenu, setShowActionsMenu] = useState(false);

  // Update modal
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [updateForm, setUpdateForm] = useState({
    curriculum: '',
    start_date: '',
    is_current: false,
    is_active: true,
  });

  // Delete modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Session management
  const [showSessionForm, setShowSessionForm] = useState(false);
  const [sessionForm, setSessionForm] = useState({
    term_number: '',
    start_date: '',
    end_date: '',
    is_current: false,
  });
  const [submittingSession, setSubmittingSession] = useState(false);
  const [editingTerm, setEditingTerm] = useState<Term | null>(null);

  // Delete term
  const [termToDelete, setTermToDelete] = useState<Term | null>(null);
  const [showDeleteTermModal, setShowDeleteTermModal] = useState(false);
  const [deletingTerm, setDeletingTerm] = useState(false);

  useEffect(() => {
    fetchData();
  }, [yearId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [yearData, curriculaData, termsData] = await Promise.all([
        api.get<AcademicYear>(`/api/school/academics/academic-years/${yearId}`),
        api.get<{ curricula: Curriculum[] }>('/api/school/academics/curricula'),
        api.get<{ terms: Term[] }>(`/api/school/academics/academic-years/${yearId}/terms`),
      ]);

      setYear(yearData);
      setCurricula(curriculaData.curricula);
      setTerms(termsData.terms);

      // Find the curriculum for this academic year
      if (yearData.curriculum) {
        const curr = curriculaData.curricula.find((c) => c.id === yearData.curriculum);
        setCurriculum(curr || null);
      }
    } catch (error) {
      toast.error('Failed to load data');
      router.push('/school/academics/academic-years');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateClick = () => {
    if (!year) return;
    setUpdateForm({
      curriculum: year.curriculum?.toString() || '',
      start_date: year.start_date,
      is_current: year.is_current,
      is_active: year.is_active,
    });
    setShowUpdateModal(true);
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!updateForm.curriculum || !updateForm.start_date) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      setUpdating(true);
      await api.patch(`/api/school/academics/academic-years/${yearId}`, updateForm);
      toast.success('Academic year updated successfully');
      setShowUpdateModal(false);
      fetchData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update academic year');
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteClick = () => {
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    try {
      setDeleting(true);
      await api.delete(`/api/school/academics/academic-years/${yearId}`);
      toast.success('Academic year deleted successfully');
      router.push('/school/academics/academic-years');
    } catch (error: any) {
      const errorMessage = error.error || error.message || 'Failed to delete academic year';
      toast.error(errorMessage);
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  // Session Management
  const handleAddSession = () => {
    setEditingTerm(null);
    setSessionForm({
      term_number: '',
      start_date: '',
      end_date: '',
      is_current: false,
    });
    setShowSessionForm(true);
  };

  const handleEditSession = (term: Term) => {
    setEditingTerm(term);
    setSessionForm({
      term_number: term.term_number.toString(),
      start_date: term.start_date,
      end_date: term.end_date,
      is_current: term.is_current,
    });
    setShowSessionForm(true);
  };

  const handleSessionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!sessionForm.term_number || !sessionForm.start_date || !sessionForm.end_date) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      setSubmittingSession(true);
      if (editingTerm) {
        await api.patch(
          `/api/school/academics/academic-years/${yearId}/terms/${editingTerm.id}`,
          sessionForm
        );
        toast.success('Session updated successfully');
      } else {
        await api.post(`/api/school/academics/academic-years/${yearId}/terms/create`, sessionForm);
        toast.success('Session created successfully');
      }
      setShowSessionForm(false);
      fetchData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save session');
    } finally {
      setSubmittingSession(false);
    }
  };

  const handleDeleteTermClick = (term: Term) => {
    setTermToDelete(term);
    setShowDeleteTermModal(true);
  };

  const handleDeleteTermConfirm = async () => {
    if (!termToDelete) return;

    try {
      setDeletingTerm(true);
      await api.delete(`/api/school/academics/academic-years/${yearId}/terms/${termToDelete.id}`);
      toast.success('Session deleted successfully');
      setShowDeleteTermModal(false);
      setTermToDelete(null);
      fetchData();
    } catch (error) {
      toast.error('Failed to delete session');
    } finally {
      setDeletingTerm(false);
    }
  };

  if (loading || !year) {
    return (
      <A4Container>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading academic year...</p>
          </div>
        </div>
      </A4Container>
    );
  }

  return (
    <A4Container>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-gray-900">{year.name}</h1>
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
            <p className="text-sm text-gray-600 mt-0.5">
              Academic year details and sessions
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleUpdateClick}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
              style={{ backgroundColor: '#1E293B' }}
            >
              <Edit className="w-4 h-4" />
              Update
            </button>
            <div className="relative">
              <button
                onClick={() => setShowActionsMenu(!showActionsMenu)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-colors"
              >
                Actions
                <ChevronDown className="w-4 h-4" />
              </button>
              {showActionsMenu && (
                <div className="absolute right-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                  <div className="p-1">
                    <button
                      onClick={() => {
                        setShowActionsMenu(false);
                        handleDeleteClick();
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

        {/* Content Grid - 3 columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left side - Academic Year Details */}
          <div className="space-y-4">
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Academic Year Details</h3>
              <div className="space-y-4">
                {/* Curriculum */}
                <div>
                  <p className="text-xs text-gray-500 mb-1">Curriculum</p>
                  <p className="text-sm font-medium text-gray-900">
                    {year.curriculum_name ? year.curriculum_name : 'Not assigned'}
                  </p>
                  {year.curriculum_code && (
                    <p className="text-xs text-gray-500">{year.curriculum_code}</p>
                  )}
                </div>

                {/* Branch */}
                <div>
                  <p className="text-xs text-gray-500 mb-1">Branch</p>
                  <p className="text-sm font-medium text-gray-900">
                    {year.branch_name || 'N/A'}
                  </p>
                </div>

                {/* Starts */}
                <div>
                  <p className="text-xs text-gray-500 mb-1">Starts</p>
                  <p className="text-sm font-medium text-gray-900">
                    {new Date(year.start_date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </p>
                </div>

                {/* Ends */}
                <div>
                  <p className="text-xs text-gray-500 mb-1">Ends</p>
                  <p className="text-sm font-medium text-gray-900">
                    {new Date(year.end_date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </p>
                </div>
              </div>
            </div>

            {/* Activity */}
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Activity</h3>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-full flex-shrink-0" style={{ backgroundColor: '#D0E76A' }}>
                    <ThumbsUp className="w-4 h-4 text-gray-800" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">
                      Created {new Date(year.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}, {new Date(year.created_at).toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-full flex-shrink-0" style={{ backgroundColor: '#4ade80' }}>
                    <CheckCircle2 className="w-4 h-4 text-green-800" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">
                      Updated {new Date(year.updated_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}, {new Date(year.updated_at).toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Center/Right - Academic Sessions (spans 2 columns) */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-gray-900">Academic Sessions</h3>
                <button
                  onClick={handleAddSession}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-white text-sm font-medium hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: '#1E293B' }}
                >
                  <Plus className="w-4 h-4" />
                  Add
                </button>
              </div>

              {terms.length === 0 ? (
                <div className="text-center py-12">
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3"
                    style={{ backgroundColor: '#D0E76A' }}
                  >
                    <Calendar className="w-6 h-6 text-gray-800" />
                  </div>
                  <p className="text-sm text-gray-500">No sessions added yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {terms.map((term) => (
                    <div
                      key={term.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <div
                          className="p-2 rounded-lg flex-shrink-0"
                          style={{ backgroundColor: '#D0E76A' }}
                        >
                          <Calendar className="w-4 h-4 text-gray-800" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <div>
                              <p className="text-sm font-medium text-gray-900">{term.name}</p>
                              <p className="text-xs text-gray-500">{term.abbreviation}</p>
                            </div>
                            {term.is_current && (
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full"
                                style={{ backgroundColor: '#4ade80', color: '#166534' }}
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                Current
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-4 mt-1.5 text-xs text-gray-600">
                            <span>
                              <span className="font-medium">Starts:</span> {new Date(term.start_date).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </span>
                            <span>
                              <span className="font-medium">Ends:</span> {new Date(term.end_date).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleEditSession(term)}
                        className="px-3 py-1.5 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors"
                        style={{ color: '#1E293B' }}
                      >
                        Update
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Update Modal */}
      {showUpdateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !updating && setShowUpdateModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between" style={{ backgroundColor: '#D0E76A' }}>
              <h2 className="text-base font-semibold text-gray-900">Update Academic Year</h2>
              <button
                type="button"
                onClick={() => !updating && setShowUpdateModal(false)}
                disabled={updating}
                className="p-1 hover:bg-lime-200 rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleUpdateSubmit} className="flex-1 overflow-y-auto p-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Curriculum *
                </label>
                <select
                  value={updateForm.curriculum}
                  onChange={(e) => setUpdateForm({ ...updateForm, curriculum: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
                  required
                >
                  <option value="">Select curriculum</option>
                  {curricula.map((curriculum) => (
                    <option key={curriculum.id} value={curriculum.id}>
                      {curriculum.name} ({curriculum.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Start Date *
                </label>
                <input
                  type="date"
                  value={updateForm.start_date}
                  onChange={(e) => setUpdateForm({ ...updateForm, start_date: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="update_is_current"
                  checked={updateForm.is_current}
                  onChange={(e) => setUpdateForm({ ...updateForm, is_current: e.target.checked })}
                  className="w-3.5 h-3.5 rounded border-gray-300"
                />
                <label htmlFor="update_is_current" className="text-xs font-medium text-gray-700">
                  Set as Current Academic Year
                </label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="update_is_active"
                  checked={updateForm.is_active}
                  onChange={(e) => setUpdateForm({ ...updateForm, is_active: e.target.checked })}
                  className="w-3.5 h-3.5 rounded border-gray-300"
                />
                <label htmlFor="update_is_active" className="text-xs font-medium text-gray-700">
                  Active
                </label>
              </div>
            </form>

            {/* Footer */}
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowUpdateModal(false)}
                disabled={updating}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpdateSubmit}
                disabled={updating}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {updating ? (
                  <>
                    <div className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Updating...
                  </>
                ) : (
                  'Update'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Session Form - Slide-in from Right */}
      {showSessionForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-end">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !submittingSession && setShowSessionForm(false)}
          ></div>

          <div className="relative bg-white shadow-2xl w-full max-w-md h-full overflow-y-auto flex flex-col">
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">
                {editingTerm ? 'Update Session' : 'Add Session'}
              </h2>
              <button
                type="button"
                onClick={() => !submittingSession && setShowSessionForm(false)}
                disabled={submittingSession}
                className="p-1 hover:bg-lime-200 rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            <form onSubmit={handleSessionSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Session Number *
                </label>
                <select
                  value={sessionForm.term_number}
                  onChange={(e) => setSessionForm({ ...sessionForm, term_number: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
                  required
                  disabled={!!editingTerm}
                >
                  <option value="">Select session</option>
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                </select>
                {curriculum && sessionForm.term_number && (
                  <p className="text-xs text-gray-500 mt-1">
                    This will create {curriculum.session_name.charAt(0).toUpperCase() + curriculum.session_name.slice(1)}{' '}
                    {sessionForm.term_number}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Start Date *
                </label>
                <input
                  type="date"
                  value={sessionForm.start_date}
                  onChange={(e) => setSessionForm({ ...sessionForm, start_date: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  End Date *
                </label>
                <input
                  type="date"
                  value={sessionForm.end_date}
                  onChange={(e) => setSessionForm({ ...sessionForm, end_date: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
                  required
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="session_is_current"
                  checked={sessionForm.is_current}
                  onChange={(e) => setSessionForm({ ...sessionForm, is_current: e.target.checked })}
                  className="w-3.5 h-3.5 rounded border-gray-300"
                />
                <label htmlFor="session_is_current" className="text-xs font-medium text-gray-700">
                  Set as Current Session
                </label>
              </div>

              {editingTerm && (
                <div className="pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    className="flex items-center gap-1.5 w-full text-sm text-gray-500 hover:text-red-600 cursor-pointer transition-colors"
                    onClick={() => {
                      setShowSessionForm(false);
                      handleDeleteTermClick(editingTerm);
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Session
                  </button>
                </div>
              )}
            </form>

            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowSessionForm(false)}
                disabled={submittingSession}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSessionSubmit}
                disabled={submittingSession}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {submittingSession ? (
                  <>
                    <div className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Saving...
                  </>
                ) : (
                  editingTerm ? 'Update' : 'Create'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Academic Year Modal */}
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
                You are about to delete <strong>{year.name}</strong>. This action will:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-600 pl-2">
                <li>Remove all associated terms/sessions</li>
                <li>Affect all classrooms using this academic year</li>
                <li>Remove all related academic data</li>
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

      {/* Delete Term Modal */}
      {showDeleteTermModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !deletingTerm && setShowDeleteTermModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-red-50 border-b border-red-100">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-red-100 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                </div>
                <h2 className="text-base font-semibold text-gray-900">Delete Session?</h2>
              </div>
              <button
                type="button"
                onClick={() => !deletingTerm && setShowDeleteTermModal(false)}
                disabled={deletingTerm}
                className="p-1 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <p className="text-sm text-gray-700">
                You are about to delete <strong>{termToDelete?.name}</strong>. This action will:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-600 pl-2">
                <li>Remove this session from the academic year</li>
                <li>Affect all academic records associated with this session</li>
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
                onClick={() => setShowDeleteTermModal(false)}
                disabled={deletingTerm}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteTermConfirm}
                disabled={deletingTerm}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 bg-red-600"
              >
                {deletingTerm ? (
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
    </A4Container>
  );
}
