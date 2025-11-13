'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowLeft,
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
  GraduationCap
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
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
  const [deleteTermDialogOpen, setDeleteTermDialogOpen] = useState(false);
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
    setDeleteDialogOpen(true);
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
      setDeleteDialogOpen(false);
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
    setDeleteTermDialogOpen(true);
  };

  const handleDeleteTermConfirm = async () => {
    if (!termToDelete) return;

    try {
      setDeletingTerm(true);
      await api.delete(`/api/school/academics/academic-years/${yearId}/terms/${termToDelete.id}`);
      toast.success('Session deleted successfully');
      setDeleteTermDialogOpen(false);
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
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-green"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-[1600px]">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => router.push('/school/academics/academic-years')}
        className="text-gray-700 hover:text-gray-900 px-0"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Academic Years
      </Button>

      {/* Header - Compact Lime Green */}
      <div
        className="rounded-lg border overflow-hidden"
        style={{ borderColor: '#bcd654' }}
      >
        <div
          className="p-5"
          style={{ backgroundColor: '#D0E76A' }}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-1">
              <div
                className="p-3 rounded-lg"
                style={{ backgroundColor: '#bcd654' }}
              >
                <GraduationCap className="w-7 h-7 text-gray-800" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-gray-900">{year.name}</h1>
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
                <div className="flex items-center gap-3 text-sm text-gray-700 mt-1">
                  <span className="flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5" />
                    {year.curriculum_name ? `${year.curriculum_name} (${year.curriculum_code})` : 'No curriculum'}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(year.start_date).toLocaleDateString()} - {new Date(year.end_date).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleUpdateClick}
                className="bg-white hover:bg-gray-50"
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="bg-white hover:bg-gray-50">
                    Actions
                    <ChevronDown className="w-4 h-4 ml-2" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={handleDeleteClick}
                    className="text-red-600 focus:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Status Bar */}
        <div className="grid grid-cols-2 bg-white border-t" style={{ borderColor: '#bcd654' }}>
          <div className="p-4 text-center border-r border-gray-200">
            <p className="text-xs font-medium text-gray-600 mb-1">Status</p>
            <span
              className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                year.is_active
                  ? 'text-green-700'
                  : 'bg-gray-100 text-gray-700'
              }`}
              style={year.is_active ? { backgroundColor: '#D0E76A' } : {}}
            >
              {year.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>
          <div className="p-4 text-center">
            <p className="text-xs font-medium text-gray-600 mb-1">Sessions</p>
            <p className="text-2xl font-bold text-gray-900">{terms.length}</p>
          </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Academic Sessions */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Academic Sessions</h2>
              <Button
                size="sm"
                onClick={handleAddSession}
                style={{ backgroundColor: '#623CA7' }}
                className="text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Session
              </Button>
            </div>

            {terms.length === 0 ? (
              <div className="text-center py-8 text-sm text-gray-500">
                No sessions added yet
              </div>
            ) : (
              <div className="space-y-2">
                {terms.map((term) => (
                  <div
                    key={term.id}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-gray-50 transition-colors"
                    style={{ borderColor: '#D0E76A' }}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium text-gray-900">
                          {term.name} ({term.abbreviation})
                        </h3>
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
                      <div className="flex items-center gap-1.5 text-xs text-gray-600">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>
                          {new Date(term.start_date).toLocaleDateString()} -{' '}
                          {new Date(term.end_date).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditSession(term)}
                    >
                      <Edit className="w-3.5 h-3.5 mr-2" />
                      Update
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Activity */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Activity</h2>
            <div className="space-y-3">
              <div className="flex items-start gap-2.5">
                <div className="p-2 rounded-full flex-shrink-0" style={{ backgroundColor: '#D0E76A' }}>
                  <ThumbsUp className="w-4 h-4 text-gray-800" />
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500 mb-0.5">Created</p>
                  <p className="text-sm text-gray-900 leading-tight">
                    {new Date(year.created_at).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {new Date(year.created_at).toLocaleTimeString()}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="p-2 rounded-full flex-shrink-0" style={{ backgroundColor: '#4ade80' }}>
                  <CheckCircle2 className="w-4 h-4 text-green-800" />
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500 mb-0.5">Updated</p>
                  <p className="text-sm text-gray-900 leading-tight">
                    {new Date(year.updated_at).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {new Date(year.updated_at).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Update Modal */}
      {showUpdateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowUpdateModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            <div
              className="sticky top-0 px-4 py-3 flex items-center justify-between rounded-t-lg"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Update Academic Year</h2>
              <button
                onClick={() => setShowUpdateModal(false)}
                className="text-gray-700 hover:text-gray-900"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateSubmit} className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Curriculum *
                </label>
                <select
                  value={updateForm.curriculum}
                  onChange={(e) => setUpdateForm({ ...updateForm, curriculum: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-school-primary-green"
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
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-school-primary-green"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="update_is_current"
                  checked={updateForm.is_current}
                  onChange={(e) => setUpdateForm({ ...updateForm, is_current: e.target.checked })}
                  className="w-3.5 h-3.5 text-school-primary-green focus:ring-school-primary-green border-gray-300 rounded"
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
                  className="w-3.5 h-3.5 text-school-primary-green focus:ring-school-primary-green border-gray-300 rounded"
                />
                <label htmlFor="update_is_active" className="text-xs font-medium text-gray-700">
                  Active
                </label>
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowUpdateModal(false)}
                  className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors"
                  disabled={updating}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-3 py-1.5 text-sm text-white rounded hover:opacity-90 transition-opacity disabled:opacity-50"
                  style={{ backgroundColor: '#623CA7' }}
                  disabled={updating}
                >
                  {updating ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Session Form - Slide-in from Right */}
      {showSessionForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-end">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowSessionForm(false)}
          ></div>

          <div className="relative bg-white shadow-2xl w-full max-w-md h-full overflow-y-auto">
            <div
              className="sticky top-0 px-4 py-3 flex items-center justify-between z-10"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">
                {editingTerm ? 'Update Session' : 'Add Session'}
              </h2>
              <button
                onClick={() => setShowSessionForm(false)}
                className="text-gray-700 hover:text-gray-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSessionSubmit} className="p-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Session Number *
                </label>
                <select
                  value={sessionForm.term_number}
                  onChange={(e) => setSessionForm({ ...sessionForm, term_number: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-school-primary-green"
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
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-school-primary-green"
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
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-school-primary-green"
                  required
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="session_is_current"
                  checked={sessionForm.is_current}
                  onChange={(e) => setSessionForm({ ...sessionForm, is_current: e.target.checked })}
                  className="w-3.5 h-3.5 text-school-primary-green focus:ring-school-primary-green border-gray-300 rounded"
                />
                <label htmlFor="session_is_current" className="text-xs font-medium text-gray-700">
                  Set as Current Session
                </label>
              </div>

              {editingTerm && (
                <div className="pt-10 mb-80 border-t border-gray-200">
									<p
										className="flex items-center justify-left gap-1.5 w-full text-sm text-gray-500 hover:text-red-600 cursor-pointer transition-colors"
										onClick={() => {
											setShowSessionForm(false);
											handleDeleteTermClick(editingTerm);
										}}
									>
										<Trash2 className="w-4 h-4" />
										Delete Session
									</p>
								</div>
              )}

              <div className="flex gap-2 ">
                <button
                  type="button"
                  onClick={() => setShowSessionForm(false)}
                  className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors"
                  disabled={submittingSession}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-3 py-1.5 text-sm text-white rounded hover:opacity-90 transition-opacity disabled:opacity-50"
                  style={{ backgroundColor: '#623CA7' }}
                  disabled={submittingSession}
                >
                  {submittingSession ? 'Saving...' : editingTerm ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Academic Year Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Delete Record
            </DialogTitle>
            <DialogDescription className="text-gray-600">
              All data associated will be lost.
              <br />
              <br />
              Are you sure you want to delete <strong>{year.name}</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={deleting}
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Term Dialog */}
      <Dialog open={deleteTermDialogOpen} onOpenChange={setDeleteTermDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Delete Record
            </DialogTitle>
            <DialogDescription className="text-gray-600">
              All data associated will be lost.
              <br />
              <br />
              Are you sure you want to delete <strong>{termToDelete?.name}</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTermDialogOpen(false)}
              disabled={deletingTerm}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteTermConfirm}
              disabled={deletingTerm}
            >
              {deletingTerm ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
