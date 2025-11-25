'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Info,
  Bookmark,
  Star,
  SlidersVertical,
  Tag,
  Menu as MenuIcon,
  SquarePen,
  ChevronDown,
  Trash2,
  X,
  AlertTriangle,
  CalendarMinus2,
  Plus
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';
import ActivityCard from '@/components/school/ActivityCard';

interface Curriculum {
  id: number;
  name: string;
  code: string;
  branch_name: string;
  session_name: string;
  level_name: string;
  level_starts_from: number;
  level_ends_at: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface CurriculumLevel {
  id: number;
  level_number: number;
  abbreviation: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export default function CurriculumDetailPage() {
  const router = useRouter();
  const params = useParams();
  const curriculumId = params.id as string;

  const [curriculum, setCurriculum] = useState<Curriculum | null>(null);
  const [levels, setLevels] = useState<CurriculumLevel[]>([]);
  const [loading, setLoading] = useState(true);
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showAddLevelModal, setShowAddLevelModal] = useState(false);
  const [showUpdateLevelModal, setShowUpdateLevelModal] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState<CurriculumLevel | null>(null);
  const [addingLevel, setAddingLevel] = useState(false);
  const [updatingLevel, setUpdatingLevel] = useState(false);
  const [deletingLevel, setDeletingLevel] = useState(false);
  const [showUpdateCurriculumModal, setShowUpdateCurriculumModal] = useState(false);
  const [updatingCurriculum, setUpdatingCurriculum] = useState(false);
  const [curriculumFormData, setCurriculumFormData] = useState({
    name: '',
    code: '',
    session_name: 'term',
    level_name: 'grade',
    level_starts_from: 1,
    level_ends_at: 8
  });
  const [levelFormData, setLevelFormData] = useState({
    level_number: curriculum?.level_starts_from || 1,
    abbreviation: '',
    name: ''
  });

  useEffect(() => {
    fetchCurriculum();
    fetchLevels();
  }, [curriculumId]);

  const fetchCurriculum = async () => {
    try {
      const data = await api.get<Curriculum>(`/api/school/academics/curricula/${curriculumId}`);
      setCurriculum(data);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load curriculum');
    } finally {
      setLoading(false);
    }
  };

  const fetchLevels = async () => {
    try {
      const data = await api.get<{ levels: CurriculumLevel[] }>(
        `/api/school/academics/curricula/${curriculumId}/levels`
      );
      setLevels(data.levels);
    } catch (error) {
      console.error('Failed to load levels');
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/api/school/academics/curricula/${curriculumId}`);
      toast.success('Curriculum deleted successfully');
      router.push('/school/academics/curricula');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete curriculum');
    } finally {
      setDeleting(false);
    }
  };

  const handleAddLevel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!levelFormData.abbreviation) {
      toast.error('Abbreviation is required');
      return;
    }
    setAddingLevel(true);
    try {
      await api.post(`/api/school/academics/curricula/${curriculumId}/levels/create`, levelFormData);
      toast.success('Level added successfully');
      setShowAddLevelModal(false);
      setLevelFormData({
        level_number: curriculum?.level_starts_from || 1,
        abbreviation: '',
        name: ''
      });
      fetchLevels();
    } catch (error: any) {
      toast.error(error.message || 'Failed to add level');
    } finally {
      setAddingLevel(false);
    }
  };

  const handleUpdateLevel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLevel || !levelFormData.abbreviation) {
      toast.error('Abbreviation is required');
      return;
    }
    setUpdatingLevel(true);
    try {
      await api.patch(`/api/school/academics/curricula/${curriculumId}/levels/${selectedLevel.id}`, levelFormData);
      toast.success('Level updated successfully');
      setShowUpdateLevelModal(false);
      setSelectedLevel(null);
      fetchLevels();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update level');
    } finally {
      setUpdatingLevel(false);
    }
  };

  const handleDeleteLevel = async () => {
    if (!selectedLevel) return;
    setDeletingLevel(true);
    try {
      await api.delete(`/api/school/academics/curricula/${curriculumId}/levels/${selectedLevel.id}`);
      toast.success('Level deleted successfully');
      setShowUpdateLevelModal(false);
      setSelectedLevel(null);
      fetchLevels();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete level');
    } finally {
      setDeletingLevel(false);
    }
  };

  const openAddModal = () => {
    setLevelFormData({
      level_number: curriculum?.level_starts_from || 1,
      abbreviation: '',
      name: ''
    });
    setShowAddLevelModal(true);
  };

  const openUpdateModal = (level: CurriculumLevel) => {
    setSelectedLevel(level);
    setLevelFormData({
      level_number: level.level_number,
      abbreviation: level.abbreviation,
      name: level.name
    });
    setShowUpdateLevelModal(true);
  };

  const openUpdateCurriculumModal = () => {
    if (curriculum) {
      setCurriculumFormData({
        name: curriculum.name,
        code: curriculum.code,
        session_name: curriculum.session_name,
        level_name: curriculum.level_name,
        level_starts_from: curriculum.level_starts_from,
        level_ends_at: curriculum.level_ends_at
      });
      setShowUpdateCurriculumModal(true);
    }
  };

  const handleUpdateCurriculum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!curriculumFormData.name || !curriculumFormData.code) {
      toast.error('Name and code are required');
      return;
    }
    setUpdatingCurriculum(true);
    try {
      await api.patch(`/api/school/academics/curricula/${curriculumId}`, curriculumFormData);
      toast.success('Curriculum updated successfully');
      setShowUpdateCurriculumModal(false);
      fetchCurriculum();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update curriculum');
    } finally {
      setUpdatingCurriculum(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading curriculum...</p>
        </div>
      </div>
    );
  }

  if (!curriculum) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Curriculum not found</p>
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
          {/* Header */}
          <div className="bg-[#D0E76A] rounded-lg border border-gray-200 py-3 px-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold text-gray-900">{curriculum.name}</h1>
                <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-600">
                  <span>{curriculum.code}</span>
                  <span>•</span>
                  <span className="capitalize">{curriculum.session_name}</span>
                  <span>•</span>
                  <span className="capitalize">
                    {curriculum.level_name} {curriculum.level_starts_from}-{curriculum.level_ends_at}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={openUpdateCurriculumModal}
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
                    <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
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
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="flex gap-6">
            {/* Left Content */}
            <div className="flex-1 space-y-6">
              {/* Curriculum Details Card */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h2 className="text-lg font-bold text-gray-900 mb-3">Curriculum Details</h2>
                <hr className="border-gray-200 mb-4" />
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Code</p>
                    <p className="text-sm font-medium text-gray-900">{curriculum.code}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Branch</p>
                    <p className="text-sm font-medium text-gray-900">{curriculum.branch_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Session Name</p>
                    <p className="text-sm font-medium text-gray-900 capitalize">{curriculum.session_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Level Name</p>
                    <p className="text-sm font-medium text-gray-900 capitalize">{curriculum.level_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Level Starts From</p>
                    <p className="text-sm font-medium text-gray-900">{curriculum.level_starts_from}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Level Ends At</p>
                    <p className="text-sm font-medium text-gray-900">{curriculum.level_ends_at}</p>
                  </div>
                </div>
              </div>

              {/* Academic Levels Card */}
              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-semibold text-gray-900">Academic Levels</h3>
                  <button
                    onClick={openAddModal}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#D0E76A] text-gray-900 rounded text-xs font-medium hover:opacity-90 transition-opacity"
                  >
                    <Plus className="w-3 h-3" />
                    Add
                  </button>
                </div>

                {levels.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 text-sm">
                    No academic levels added yet. Click the Add button to create one.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse border border-gray-200">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-2 px-3 text-xs font-bold text-gray-500 border border-gray-200">Name</th>
                          <th className="text-left py-2 px-3 text-xs font-bold text-gray-500 border border-gray-200">Level</th>
                          <th className="text-right py-2 px-3 text-xs font-bold text-gray-500 border border-gray-200">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {levels.map((level) => (
                          <tr key={level.id} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-3 px-3 border border-gray-200">
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-50 rounded-lg">
                                  <CalendarMinus2 className="w-4 h-4 text-blue-600" />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-900">{level.name || curriculum.level_name}</p>
                                  <p className="text-xs text-gray-500">{level.abbreviation}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3 border border-gray-200">
                              <p className="text-sm font-medium text-gray-900">{level.level_number}</p>
                            </td>
                            <td className="py-3 px-3 text-right border border-gray-200">
                              <button
                                onClick={() => openUpdateModal(level)}
                                className="text-sm text-school-primary-navy hover:underline font-medium"
                              >
                                Update
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Right Sidebar - Activity Card */}
            <div className="w-80 flex-shrink-0">
              <ActivityCard
                createdAt={curriculum.created_at}
                updatedAt={curriculum.updated_at}
              />
            </div>
          </div>
        </div>
      </A4Container>

      {/* Update Curriculum Modal */}
      {showUpdateCurriculumModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowUpdateCurriculumModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div
              className="sticky top-0 px-6 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Update Curriculum</h2>
              <button
                type="button"
                onClick={() => setShowUpdateCurriculumModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleUpdateCurriculum} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Curriculum Name
                  </label>
                  <input
                    type="text"
                    value={curriculumFormData.name}
                    onChange={(e) => setCurriculumFormData({ ...curriculumFormData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Curriculum Code
                  </label>
                  <input
                    type="text"
                    value={curriculumFormData.code}
                    onChange={(e) => setCurriculumFormData({ ...curriculumFormData, code: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Session Name
                  </label>
                  <select
                    value={curriculumFormData.session_name}
                    onChange={(e) => setCurriculumFormData({ ...curriculumFormData, session_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm"
                  >
                    <option value="term">Term</option>
                    <option value="semester">Semester</option>
                    <option value="quarter">Quarter</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Level Name
                  </label>
                  <select
                    value={curriculumFormData.level_name}
                    onChange={(e) => setCurriculumFormData({ ...curriculumFormData, level_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm"
                  >
                    <option value="form">Form</option>
                    <option value="grade">Grade</option>
                    <option value="level">Level</option>
                    <option value="standard">Standard</option>
                    <option value="year">Year</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Level Starts From
                  </label>
                  <input
                    type="number"
                    value={curriculumFormData.level_starts_from}
                    onChange={(e) => setCurriculumFormData({ ...curriculumFormData, level_starts_from: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm"
                    min="1"
                    max="20"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Level Ends At
                  </label>
                  <input
                    type="number"
                    value={curriculumFormData.level_ends_at}
                    onChange={(e) => setCurriculumFormData({ ...curriculumFormData, level_ends_at: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm"
                    min="1"
                    max="20"
                    required
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowUpdateCurriculumModal(false)}
                  className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingCurriculum}
                  className="px-4 py-2 text-sm bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {updatingCurriculum ? 'Updating...' : 'Update Curriculum'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Level Modal */}
      {showAddLevelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowAddLevelModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Header */}
            <div
              className="px-6 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Add Level</h2>
              <button
                type="button"
                onClick={() => setShowAddLevelModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleAddLevel} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Level Number
                </label>
                <input
                  type="number"
                  value={levelFormData.level_number}
                  onChange={(e) => setLevelFormData({ ...levelFormData, level_number: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm"
                  min={curriculum?.level_starts_from}
                  max={curriculum?.level_ends_at}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Abbreviation
                </label>
                <input
                  type="text"
                  value={levelFormData.abbreviation}
                  onChange={(e) => setLevelFormData({ ...levelFormData, abbreviation: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm"
                  placeholder="e.g., G1, P1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Name (Optional)
                </label>
                <input
                  type="text"
                  value={levelFormData.name}
                  onChange={(e) => setLevelFormData({ ...levelFormData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm"
                  placeholder="e.g., First Grade"
                />
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddLevelModal(false)}
                  className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingLevel}
                  className="px-4 py-2 text-sm bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {addingLevel ? 'Adding...' : 'Add Level'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Level Modal */}
      {showUpdateLevelModal && selectedLevel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowUpdateLevelModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Header */}
            <div
              className="px-6 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Update Level</h2>
              <button
                type="button"
                onClick={() => setShowUpdateLevelModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleUpdateLevel} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Level Number
                </label>
                <input
                  type="number"
                  value={levelFormData.level_number}
                  onChange={(e) => setLevelFormData({ ...levelFormData, level_number: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm"
                  min={curriculum?.level_starts_from}
                  max={curriculum?.level_ends_at}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Abbreviation
                </label>
                <input
                  type="text"
                  value={levelFormData.abbreviation}
                  onChange={(e) => setLevelFormData({ ...levelFormData, abbreviation: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Name (Optional)
                </label>
                <input
                  type="text"
                  value={levelFormData.name}
                  onChange={(e) => setLevelFormData({ ...levelFormData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent text-sm"
                />
              </div>

              {/* Footer */}
              <div className="flex justify-between gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleDeleteLevel}
                  disabled={deletingLevel}
                  className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {deletingLevel ? 'Deleting...' : 'Delete'}
                </button>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowUpdateLevelModal(false)}
                    className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updatingLevel}
                    className="px-4 py-2 text-sm bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    {updatingLevel ? 'Updating...' : 'Update'}
                  </button>
                </div>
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
            <div className="px-6 py-3 flex items-center justify-between bg-red-500">
              <h2 className="text-base font-semibold text-white">Delete Curriculum</h2>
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
                  Are you sure you want to delete this curriculum? All associated data will be permanently removed. This action cannot be undone.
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
                  {deleting ? 'Deleting...' : 'Delete Curriculum'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
