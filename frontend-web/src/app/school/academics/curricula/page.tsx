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
  Grid3x3,
  LayoutGrid,
  List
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

type ViewMode = '3-column' | '4-column' | 'list';

export default function CurriculaPage() {
  const router = useRouter();
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedCurriculum, setSelectedCurriculum] = useState<Curriculum | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('3-column');

  useEffect(() => {
    // Load saved view preference
    const savedView = localStorage.getItem('curricula_view_mode') as ViewMode;
    if (savedView) {
      setViewMode(savedView);
    }
    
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

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem('curricula_view_mode', mode);
    toast.success(`Switched to ${mode === 'list' ? 'list' : mode} view`);
  };

  const handleDeleteClick = (curriculum: Curriculum) => {
    setSelectedCurriculum(curriculum);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedCurriculum) return;

    setDeleting(true);
    try {
      await api.delete(`/api/school/academics/curricula/${selectedCurriculum.id}`);
      toast.success('Curriculum deleted successfully');
      setDeleteDialogOpen(false);
      setSelectedCurriculum(null);
      fetchCurricula();
    } catch (error) {
      toast.error('Failed to delete curriculum');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading curricula...</p>
        </div>
      </div>
    );
  }

  const getGridClass = () => {
    switch (viewMode) {
      case '3-column':
        return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4';
      case '4-column':
        return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4';
      case 'list':
        return 'space-y-3';
      default:
        return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4';
    }
  };

  return (
    <>
      <div className="space-y-6 max-w-[1400px]">
        {/* Header with View Switcher */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Curricula</h1>
            <p className="text-sm text-gray-600 mt-0.5">
              Manage your school's academic curricula and programs
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* View Mode Switcher */}
            <div className="flex items-center bg-white border border-gray-200 rounded-lg p-1">
              <button
                onClick={() => handleViewModeChange('3-column')}
                className={`p-2 rounded transition-colors ${
                  viewMode === '3-column'
                    ? 'bg-school-primary-purple text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                title="3 Column Grid"
              >
                <Grid3x3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleViewModeChange('4-column')}
                className={`p-2 rounded transition-colors ${
                  viewMode === '4-column'
                    ? 'bg-school-primary-purple text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                title="4 Column Grid"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleViewModeChange('list')}
                className={`p-2 rounded transition-colors ${
                  viewMode === 'list'
                    ? 'bg-school-primary-purple text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                title="List View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            <Button
              onClick={() => router.push('/school/academics/curricula/create')}
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Curriculum
            </Button>
          </div>
        </div>

        {/* Empty State */}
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
            <Button
              onClick={() => router.push('/school/academics/curricula/create')}
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Curriculum
            </Button>
          </div>
        ) : (
          /* Curricula Display */
          <div className={getGridClass()}>
            {curricula.map((curriculum) => (
              viewMode === 'list' ? (
                /* List View */
                <div
                  key={curriculum.id}
                  className="bg-white rounded-lg border border-gray-200 hover:shadow-md transition-all p-4"
                >
                  <div className="flex items-center gap-4">
                    {/* Icon */}
                    <div 
                      className="p-3 rounded-lg flex-shrink-0"
                      style={{ backgroundColor: '#D0E76A' }}
                    >
                      <GraduationCap className="w-6 h-6 text-gray-800" />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-base font-bold text-gray-900 truncate">
                          {curriculum.name}
                        </h3>
                        {curriculum.is_active && (
                          <span 
                            className="text-xs font-medium px-2 py-1 rounded"
                            style={{ backgroundColor: '#D0E76A', color: '#1F2937' }}
                          >
                            Active
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-gray-600">
                        <span className="flex items-center gap-1">
                          <FileText className="w-3 h-3" />
                          {curriculum.code}
                        </span>
                        <span>•</span>
                        <span>{curriculum.levels_count} Levels</span>
                        <span>•</span>
                        <span>{curriculum.subjects_count} Subjects</span>
                        <span>•</span>
                        <span className="capitalize">{curriculum.session_name}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 flex-shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/school/academics/curricula/${curriculum.id}`)}
                        className="text-school-primary-purple border-school-primary-purple/20 hover:bg-school-primary-purple/5"
                      >
                        <Eye className="w-4 h-4 mr-1.5" />
                        View
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteClick(curriculum)}
                        className="text-red-600 border-red-200 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                /* Grid View (3 or 4 column) */
                <div
                  key={curriculum.id}
                  className="bg-white rounded-lg border border-gray-200 hover:shadow-lg transition-all overflow-hidden group"
                >
                  {/* Lime Green Header */}
                  <div 
                    className="p-4 border-b"
                    style={{ backgroundColor: '#D0E76A', borderColor: '#bcd654' }}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div 
                          className="p-2 rounded-lg group-hover:opacity-90 transition-opacity"
                          style={{ backgroundColor: '#bcd654' }}
                        >
                          <GraduationCap className="w-5 h-5 text-gray-800" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-base font-bold text-gray-900 truncate">
                            {curriculum.name}
                          </h3>
                          <p className="text-xs text-gray-700 flex items-center gap-1">
                            <FileText className="w-3 h-3" />
                            {curriculum.code}
                          </p>
                        </div>
                      </div>
                      {curriculum.is_active && (
                        <span 
                          className="text-xs font-medium px-2 py-1 rounded flex-shrink-0"
                          style={{ backgroundColor: '#bcd654', color: '#1F2937' }}
                        >
                          Active
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-4 space-y-3">
                    {/* Info Grid */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
                        <p className="text-xs text-gray-600 mb-1">Session Type</p>
                        <p className="text-sm font-semibold text-gray-900 capitalize">
                          {curriculum.session_name}
                        </p>
                      </div>
                      <div className="bg-purple-50 rounded-lg p-3 border border-purple-100">
                        <p className="text-xs text-gray-600 mb-1">Level Name</p>
                        <p className="text-sm font-semibold text-gray-900 capitalize">
                          {curriculum.level_name}
                        </p>
                      </div>
                    </div>

                    {/* Stats Row */}
                    <div className="flex items-center gap-3 text-xs">
                      <div className="flex items-center gap-1.5 text-gray-600">
                        <div 
                          className="w-1.5 h-1.5 rounded-full" 
                          style={{ backgroundColor: '#D0E76A' }}
                        />
                        <span className="font-medium">{curriculum.levels_count}</span>
                        <span>Levels</span>
                      </div>
                      <div className="w-px h-4 bg-gray-200" />
                      <div className="flex items-center gap-1.5 text-gray-600">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                        <span className="font-medium">{curriculum.subjects_count}</span>
                        <span>Subjects</span>
                      </div>
                    </div>

                    {/* Level Range */}
                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                      <p className="text-xs text-gray-600 mb-1">Academic Levels</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {curriculum.level_name} {curriculum.level_starts_from} - {curriculum.level_name}{' '}
                        {curriculum.level_ends_at}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-2 border-t border-gray-100">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/school/academics/curricula/${curriculum.id}`)}
                        className="flex-1 text-school-primary-purple border-school-primary-purple/20 hover:bg-school-primary-purple/5"
                      >
                        <Eye className="w-4 h-4 mr-1.5" />
                        View
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteClick(curriculum)}
                        className="text-red-600 border-red-200 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              )
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              Delete Curriculum?
            </DialogTitle>
            <DialogDescription className="space-y-3 pt-2">
              <p>
                You are about to delete <strong>{selectedCurriculum?.name}</strong>. This action will:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-600 pl-2">
                <li>Remove all associated levels and subjects</li>
                <li>Affect classrooms using this curriculum</li>
                <li>Remove all grading presets and assessment types</li>
              </ul>
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 mt-3">
                <p className="text-sm font-semibold text-red-900">
                  This action cannot be undone. Are you sure you want to proceed?
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false);
                setSelectedCurriculum(null);
              }}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleDeleteConfirm}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Yes, Delete Curriculum
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}