'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  SquarePen,
  ChevronDown,
  ChevronRight,
  Trash2,
  X,
  AlertTriangle,
  Calendar,
  GraduationCap
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { financeService, FeeStructure } from '@/lib/financeService';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';
import ActivityCard from '@/components/school/ActivityCard';

interface ClassroomInfo {
  id: number;
  name: string;
  code: string;
  student_count: number;
  active_students_count: number;
  total_students_count: number;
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
}

export default function FeeStructureDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = parseInt(params.id as string);

  const [structure, setStructure] = useState<FeeStructure | null>(null);
  const [classrooms, setClassrooms] = useState<ClassroomInfo[]>([]);
  const [terms, setTerms] = useState<Term[]>([]);
  const [loading, setLoading] = useState(true);
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [updateFormData, setUpdateFormData] = useState({
    name: '',
    is_active: true
  });

  useEffect(() => {
    fetchStructure();
  }, [id]);

  const fetchStructure = async () => {
    try {
      setLoading(true);
      const data = await financeService.getFeeStructure(id);
      setStructure(data);
      setUpdateFormData({
        name: data.name,
        is_active: data.is_active
      });

      // Fetch classroom details with student counts
      if (data.classes && data.classes.length > 0) {
        fetchClassrooms(data.classes);
      }

      // Fetch terms from the academic year
      if (data.academic_year) {
        fetchTerms(data.academic_year);
      }
    } catch (error) {
      toast.error('Failed to load fee structure');
      router.push('/school/finance/fee-structures');
    } finally {
      setLoading(false);
    }
  };

  const fetchClassrooms = async (classIds: number[]) => {
    try {
      const data = await api.get<{ classes: ClassroomInfo[] }>('/api/school/academics/classrooms');
      const filteredClasses = (data.classes || []).filter(c => classIds.includes(c.id));
      setClassrooms(filteredClasses);
    } catch (error) {
      console.error('Failed to load classrooms');
    }
  };

  const fetchTerms = async (academicYearId: number) => {
    try {
      const data = await api.get<{ terms: Term[] }>(`/api/school/academics/academic-years/${academicYearId}/terms`);
      setTerms(data.terms || []);
    } catch (error) {
      console.error('Failed to load terms');
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await financeService.deleteFeeStructure(id);
      toast.success('Fee structure deleted successfully');
      router.push('/school/finance/fee-structures');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete fee structure');
    } finally {
      setDeleting(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateFormData.name.trim()) {
      toast.error('Name is required');
      return;
    }
    setUpdating(true);
    try {
      await financeService.updateFeeStructure(id, updateFormData);
      toast.success('Fee structure updated successfully');
      setShowUpdateModal(false);
      fetchStructure();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update fee structure');
    } finally {
      setUpdating(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Calculate total students from classrooms
  const totalStudents = classrooms.reduce((sum, c) => sum + (c.active_students_count || 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!structure) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Fee structure not found</p>
        <button
          onClick={() => router.back()}
          className="mt-4 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <>
      <A4Container>
        <div className="space-y-6">
          {/* Header - No green background */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{structure.name}</h1>
              <p className="text-sm text-gray-600">Fee Structure</p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowUpdateModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
              >
                <SquarePen className="w-4 h-4" />
                Update
              </button>

              <div className="relative">
                <button
                  onClick={() => setShowActionsMenu(!showActionsMenu)}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors text-sm bg-white"
                >
                  Actions
                  <ChevronDown className="w-4 h-4" />
                </button>

                {showActionsMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setShowActionsMenu(false)}
                    ></div>
                    <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
                      <div className="p-1">
                        <button
                          onClick={() => {
                            setShowActionsMenu(false);
                            setShowDeleteModal(true);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-red-50 transition-colors text-left text-sm text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="flex gap-6">
            {/* Left Content - Fee Structure Details */}
            <div className="flex-1">
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <h2 className="text-base font-semibold text-gray-900 mb-3">Fee Structure Details</h2>
                <hr className="border-gray-200 mb-4" />
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Curriculum</p>
                    <p className="text-sm font-medium text-gray-900">{structure.curriculum_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Branch</p>
                    <p className="text-sm font-medium text-gray-900">{structure.branch_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Academic Year</p>
                    <p className="text-sm font-medium text-gray-900">{structure.academic_year_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Status</p>
                    <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${
                      structure.is_active
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {structure.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Sidebar - Classrooms */}
            <div className="w-80 flex-shrink-0">
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <h2 className="text-base font-semibold text-gray-900 mb-3">
                  Classrooms ({classrooms.length})
                </h2>
                <hr className="border-gray-200 mb-4" />
                {classrooms.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">No classrooms assigned</p>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {classrooms.map((classroom) => (
                      <Link
                        key={classroom.id}
                        href={`/school/academics/classrooms/${classroom.id}`}
                        target="_blank"
                        className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg hover:bg-[#D0E76A]/20 transition-colors group"
                      >
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-[#D0E76A]/30 rounded-lg">
                            <GraduationCap className="w-4 h-4 text-gray-700" />
                          </div>
                          <span className="text-sm font-medium text-school-primary-navy group-hover:underline">{classroom.name}</span>
                        </div>
                        <span className="text-xs text-gray-500">
                          {classroom.active_students_count || 0} students
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <p className="text-xs text-gray-500">
                    Total Students: <span className="font-semibold text-gray-900">{totalStudents}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Academic Sessions & Activity Row */}
          <div className="flex gap-6">
            {/* Left - Academic Sessions */}
            <div className="flex-1">
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                {/* Green Header */}
                <div className="bg-[#D0E76A] px-4 py-3">
                  <h2 className="text-base font-semibold text-gray-900">Academic Sessions</h2>
                </div>

                <div className="p-4">
                  {terms.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-8">No academic sessions found</p>
                  ) : (
                    <div className="space-y-2">
                      {terms.map((term) => (
                        <div
                          key={term.id}
                          className="flex items-center py-3 px-4 bg-gray-50 rounded-lg hover:bg-[#D0E76A]/10 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-[#D0E76A]/30 rounded-lg">
                              <Calendar className="w-4 h-4 text-gray-700" />
                            </div>
                            <span className="text-sm font-medium text-gray-900">{term.name}</span>
                          </div>

                          <div className="flex-1 flex justify-center">
                            <div className="text-left">
                              <p className="text-sm font-medium text-gray-900">
                                <span className="text-gray-500">Starts:</span> {formatDate(term.start_date)}
                              </p>
                              <p className="text-xs text-gray-400">
                                <span className="text-gray-400">Ends:</span> {formatDate(term.end_date)}
                              </p>
                            </div>
                          </div>

                          <button
                            onClick={() => router.push(`/school/finance/fee-structures/${id}/session?id=${term.id}`)}
                            className="text-school-primary-navy hover:text-school-primary-navy/80 text-sm font-medium inline-flex items-center gap-1"
                          >
                            View <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Sidebar - Activity Card */}
            <div className="w-80 flex-shrink-0">
              <ActivityCard
                createdAt={structure.created_at}
                updatedAt={structure.updated_at}
              />
            </div>
          </div>
        </div>
      </A4Container>

      {/* Update Modal */}
      {showUpdateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowUpdateModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Header */}
            <div className="px-6 py-4 bg-[#D0E76A] flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Update Fee Structure</h2>
              <button
                type="button"
                onClick={() => setShowUpdateModal(false)}
                className="p-1 hover:bg-white/50 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-700" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleUpdate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Name *
                </label>
                <input
                  type="text"
                  value={updateFormData.name}
                  onChange={(e) => setUpdateFormData({ ...updateFormData, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                  required
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={updateFormData.is_active}
                  onChange={(e) => setUpdateFormData({ ...updateFormData, is_active: e.target.checked })}
                  className="w-4 h-4 text-school-primary-navy focus:ring-school-primary-navy border-gray-300 rounded"
                />
                <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
                  Active
                </label>
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowUpdateModal(false)}
                  className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="px-4 py-2 text-sm bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {updating ? 'Updating...' : 'Update'}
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
            onClick={() => setShowDeleteModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Header */}
            <div className="px-6 py-4 bg-red-500 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Delete Fee Structure</h2>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="p-1 hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <p className="text-sm text-gray-700">
                  Are you sure you want to delete <strong>{structure.name}</strong>? This will permanently delete all sessions, fee items, and related data. This action cannot be undone.
                </p>
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {deleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
