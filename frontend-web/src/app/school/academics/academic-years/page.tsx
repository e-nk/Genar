'use client';

import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';

interface AcademicYear {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  is_active: boolean;
  branch: number;
  branch_name: string;
}

export default function AcademicYearsPage() {
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingYear, setEditingYear] = useState<AcademicYear | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    start_date: '',
    end_date: '',
    is_current: false,
    is_active: true,
  });

  useEffect(() => {
    fetchYears();
  }, []);

  const fetchYears = async () => {
    try {
      setLoading(true);
      const data = await api.get<{ academic_years: AcademicYear[] }>('/api/school/academics/academic-years');
      setYears(data.academic_years);
    } catch (error) {
      toast.error('Failed to load academic years');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingYear(null);
    setFormData({
      name: '',
      start_date: '',
      end_date: '',
      is_current: false,
      is_active: true,
    });
    setShowModal(true);
  };

  const handleEdit = (year: AcademicYear) => {
    setEditingYear(year);
    setFormData({
      name: year.name,
      start_date: year.start_date,
      end_date: year.end_date,
      is_current: year.is_current,
      is_active: year.is_active,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.start_date || !formData.end_date) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (new Date(formData.start_date) >= new Date(formData.end_date)) {
      toast.error('Start date must be before end date');
      return;
    }

    try {
      setSubmitting(true);
      if (editingYear) {
        await api.patch(`/api/school/academics/academic-years/${editingYear.id}`, formData);
        toast.success('Academic year updated successfully');
      } else {
        await api.post('/api/school/academics/academic-years/create', formData);
        toast.success('Academic year created successfully');
      }
      setShowModal(false);
      fetchYears();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save academic year');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (year: AcademicYear) => {
    if (!window.confirm(`Delete "${year.name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await api.delete(`/api/school/academics/academic-years/${year.id}`);
      toast.success('Academic year deleted successfully');
      fetchYears();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete academic year');
    }
  };

  if (loading && years.length === 0) {
    return (
      <A4Container>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-blue"></div>
        </div>
      </A4Container>
    );
  }

  return (
    <A4Container>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
          <h1 className="text-xl font-semibold text-gray-900">Academic Years</h1>
          <button
            onClick={handleCreate}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-school-primary-blue text-white text-sm rounded hover:bg-school-primary-violet transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Academic Year
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Start Date
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  End Date
                </th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {years.map((year) => (
                <tr key={year.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900">{year.name}</span>
                      {year.is_current && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-green-100 text-green-800">
                          <CheckCircle className="w-3 h-3" />
                          Current
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-gray-700">
                    {new Date(year.start_date).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-2.5 text-gray-700">
                    {new Date(year.end_date).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    {year.is_active ? (
                      <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-gray-100 text-gray-800">
                        Inactive
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => handleEdit(year)}
                        className="p-1 text-gray-600 hover:text-school-primary-blue rounded hover:bg-gray-100"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(year)}
                        className="p-1 text-gray-600 hover:text-red-600 rounded hover:bg-gray-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {years.length === 0 && (
          <div className="text-center py-12">
            <p className="text-sm text-gray-500">No academic years found</p>
            <button
              onClick={handleCreate}
              className="mt-3 text-sm text-school-primary-blue hover:underline"
            >
              Create your first academic year
            </button>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          ></div>
          
          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="sticky top-0 bg-school-primary-blue text-white px-4 py-3 flex items-center justify-between rounded-t-lg">
              <h2 className="text-base font-semibold">
                {editingYear ? 'Edit Academic Year' : 'Create Academic Year'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-white/80 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  placeholder="e.g., 2024/2025"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    End Date *
                  </label>
                  <input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="is_current"
                  checked={formData.is_current}
                  onChange={(e) => setFormData({ ...formData, is_current: e.target.checked })}
                  className="w-3.5 h-3.5 text-school-primary-blue focus:ring-school-primary-blue border-gray-300 rounded"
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
                  className="w-3.5 h-3.5 text-school-primary-blue focus:ring-school-primary-blue border-gray-300 rounded"
                />
                <label htmlFor="is_active" className="text-xs font-medium text-gray-700">
                  Active
                </label>
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-3 py-1.5 text-sm bg-school-primary-blue text-white rounded hover:bg-school-primary-violet transition-colors disabled:opacity-50"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : editingYear ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </A4Container>
  );
}