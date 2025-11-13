'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Calendar,
  GraduationCap,
  ChevronRight,
  BookOpen,
  CheckCircle2,
  LayoutGrid,
  List as ListIcon,
  AlertTriangle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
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

type ViewMode = 'grid' | 'list';

const VIEW_MODE_KEY = 'academic_years_view_mode';

export default function AcademicYearsPage() {
  const router = useRouter();
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [yearToDelete, setYearToDelete] = useState<AcademicYear | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    curriculum: '',
    start_date: '',
    is_current: false,
    is_active: true,
  });

  useEffect(() => {
    const saved = localStorage.getItem(VIEW_MODE_KEY) as ViewMode;
    if (saved) setViewMode(saved);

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

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem(VIEW_MODE_KEY, mode);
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

  const handleDeleteClick = (year: AcademicYear, e: React.MouseEvent) => {
    e.stopPropagation();
    setYearToDelete(year);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!yearToDelete) return;

    setDeleting(true);
    try {
      await api.delete(`/api/school/academics/academic-years/${yearToDelete.id}`);
      toast.success('Academic year deleted successfully');
      setDeleteDialogOpen(false);
      setYearToDelete(null);
      fetchData();
    } catch (error: any) {
      const errorMessage = error.error || error.message || 'Failed to delete academic year';
      toast.error(errorMessage);
    } finally {
      setDeleting(false);
    }
  };

  const handleCardClick = (yearId: number) => {
    router.push(`/school/academics/academic-years/${yearId}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-green"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Academic Years</h1>
        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div
            className="flex items-center gap-1 rounded-lg p-1"
            style={{ border: '1px solid #D0E76A' }}
          >
            <button
              onClick={() => handleViewModeChange('grid')}
              className={`p-1.5 rounded ${
                viewMode === 'grid'
                  ? 'text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
              style={viewMode === 'grid' ? { backgroundColor: '#1E293B' } : {}}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleViewModeChange('list')}
              className={`p-1.5 rounded ${
                viewMode === 'list'
                  ? 'text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
              style={viewMode === 'list' ? { backgroundColor: '#1E293B' } : {}}
              title="List View"
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>

          <Button
            onClick={handleCreate}
            className="gap-1.5"
            style={{ backgroundColor: '#1E293B' }}
          >
            <Plus className="w-4 h-4" />
            Add Academic Year
          </Button>
        </div>
      </div>

      {/* Content */}
      {years.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-sm text-gray-500 mb-3">No academic years found</p>
          <Button onClick={handleCreate} variant="outline" className="gap-1.5">
            <Plus className="w-4 h-4" />
            Create your first academic year
          </Button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {years.map((year) => (
            <div
              key={year.id}
              onClick={() => handleCardClick(year.id)}
              className="rounded-lg border overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
              style={{ borderColor: '#D0E76A' }}
            >
              <div
                className="p-4"
                style={{ backgroundColor: '#D0E76A' }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="p-2 rounded-lg"
                    style={{ backgroundColor: '#bcd654' }}
                  >
                    <GraduationCap className="w-5 h-5 text-gray-800" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-gray-900">{year.name}</h3>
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
                    <p className="text-xs text-gray-700 mt-0.5">
                      {year.curriculum_name ? `${year.curriculum_name} (${year.curriculum_code})` : 'No curriculum'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-4 space-y-2 text-sm text-gray-700">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <span>
                    {new Date(year.start_date).toLocaleDateString()} - {new Date(year.end_date).toLocaleDateString()}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                  <span
                    className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${
                      year.is_active
                        ? 'text-green-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                    style={year.is_active ? { backgroundColor: '#D0E76A' } : {}}
                  >
                    {year.is_active ? 'Active' : 'Inactive'}
                  </span>
                  <button
                    onClick={(e) => handleDeleteClick(year, e)}
                    className="text-xs text-red-600 hover:text-red-700 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                  Curriculum
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                  Start Date
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {years.map((year) => (
                <tr
                  key={year.id}
                  className="hover:bg-gray-50 transition-colors"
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
                          <span className="font-medium text-gray-900">{year.name}</span>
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
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    {year.curriculum_name || '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    {new Date(year.start_date).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2.5 py-1 text-xs font-medium rounded-full ${
                        year.is_active
                          ? 'text-green-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                      style={year.is_active ? { backgroundColor: '#D0E76A' } : {}}
                    >
                      {year.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleCardClick(year.id)}
                      className="inline-flex items-center gap-1 text-sm font-medium hover:underline"
                      style={{ color: '#1E293B' }}
                    >
                      <ChevronRight className="w-4 h-4" />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowCreateModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            <div
              className="sticky top-0 px-4 py-3 flex items-center justify-between rounded-t-lg"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Create Academic Year</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-gray-700 hover:text-gray-900"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-3">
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

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-3 py-1.5 text-sm text-white rounded hover:opacity-90 transition-opacity disabled:opacity-50"
                  style={{ backgroundColor: '#623CA7' }}
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Dialog */}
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
              Are you sure you want to delete <strong>{yearToDelete?.name} {yearToDelete?.curriculum_name && `(${yearToDelete.curriculum_name})`}</strong>?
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
    </div>
  );
}
