'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Plus, 
  Users, 
  BookOpen, 
  User, 
  Eye, 
  Trash2, 
  Search,
  LayoutGrid,
  List as ListIcon,
  AlertTriangle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

interface Classroom {
  id: number;
  name: string;
  code: string;
  branch_name: string;
  curriculum_name: string;
  level_name: string;
  teacher_name: string | null;
  capacity: number;
  student_count: number;
  is_active: boolean;
  created_at: string;
}

type ViewMode = 'grid-3' | 'grid-4' | 'list';

const VIEW_MODE_KEY = 'classrooms_view_mode';

export default function ClassroomsPage() {
  const router = useRouter();
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid-3');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [classroomToDelete, setClassroomToDelete] = useState<Classroom | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    // Load saved view mode
    const saved = localStorage.getItem(VIEW_MODE_KEY) as ViewMode;
    if (saved) setViewMode(saved);
    
    fetchClassrooms();
  }, []);

  const fetchClassrooms = async () => {
    try {
      const data = await api.get<{ classes: Classroom[] }>('/api/school/academics/classrooms');
      setClassrooms(data.classes);
    } catch (error) {
      toast.error('Failed to load classrooms');
    } finally {
      setLoading(false);
    }
  };

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem(VIEW_MODE_KEY, mode);
  };

  const handleDeleteClick = (classroom: Classroom) => {
    setClassroomToDelete(classroom);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!classroomToDelete) return;

    setDeleting(true);
    try {
      await api.delete(`/api/school/academics/classrooms/${classroomToDelete.id}`);
      toast.success('Classroom deleted successfully');
      setDeleteDialogOpen(false);
      setClassroomToDelete(null);
      fetchClassrooms();
    } catch (error) {
      toast.error('Failed to delete classroom');
    } finally {
      setDeleting(false);
    }
  };

  const filteredClassrooms = classrooms.filter(classroom => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      classroom.name.toLowerCase().includes(query) ||
      classroom.code.toLowerCase().includes(query) ||
      classroom.curriculum_name.toLowerCase().includes(query) ||
      classroom.level_name.toLowerCase().includes(query)
    );
  });

  const getGridClass = () => {
    switch (viewMode) {
      case 'grid-3':
        return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4';
      case 'grid-4':
        return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3';
      case 'list':
        return 'flex flex-col gap-3';
      default:
        return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading classrooms...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6 max-w-[1600px]">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Classrooms</h1>
            <p className="text-sm text-gray-600 mt-1">
              Manage your school's classrooms and class groups
            </p>
          </div>
          <Button
            onClick={() => router.push('/school/academics/classrooms/create')}
            size="sm"
            className="bg-school-primary-purple hover:bg-school-primary-purple/90"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Classroom
          </Button>
        </div>

        {/* Search & View Controls */}
        <div className="flex items-center gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search classrooms by name, code, curriculum, or level..."
              className="pl-10"
            />
          </div>
          
          {/* View Mode Buttons */}
          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-lg p-1">
            <button
              onClick={() => handleViewModeChange('grid-3')}
              className={`p-2 rounded transition-colors ${
                viewMode === 'grid-3'
                  ? 'bg-school-primary-purple text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
              title="3 Column Grid"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleViewModeChange('grid-4')}
              className={`p-2 rounded transition-colors ${
                viewMode === 'grid-4'
                  ? 'bg-school-primary-purple text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
              title="4 Column Grid"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
              </svg>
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
              <ListIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Results Count */}
        {searchQuery && (
          <p className="text-sm text-gray-600">
            Found {filteredClassrooms.length} classroom{filteredClassrooms.length !== 1 ? 's' : ''}
          </p>
        )}

        {/* Empty State */}
        {filteredClassrooms.length === 0 && !searchQuery ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="w-16 h-16 bg-purple-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-purple-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Classrooms Yet</h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              Get started by creating your first classroom. You can assign teachers and add students to each classroom.
            </p>
            <Button
              onClick={() => router.push('/school/academics/classrooms/create')}
              size="sm"
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create First Classroom
            </Button>
          </div>
        ) : filteredClassrooms.length === 0 && searchQuery ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <Search className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600">No classrooms match your search</p>
          </div>
        ) : viewMode === 'list' ? (
          /* List View */
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead style={{ backgroundColor: '#D0E76A' }}>
                <tr>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                    Classroom
                  </th>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                    Curriculum & Level
                  </th>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                    Teacher
                  </th>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                    Students
                  </th>
                  <th className="text-right px-6 py-3 text-sm font-semibold text-gray-900">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredClassrooms.map((classroom) => (
                  <tr key={classroom.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div 
                          className="p-2 rounded-lg"
                          style={{ backgroundColor: '#D0E76A' }}
                        >
                          <Users className="w-4 h-4 text-gray-800" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{classroom.name}</p>
                          <p className="text-sm text-gray-600">{classroom.code}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{classroom.curriculum_name}</p>
                        <p className="text-sm text-gray-600">{classroom.level_name}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-gray-900">
                        {classroom.teacher_name || <span className="text-gray-400">Not assigned</span>}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-[100px]">
                          <div
                            className="bg-school-primary-purple h-2 rounded-full transition-all"
                            style={{
                              width: `${Math.min((classroom.student_count / classroom.capacity) * 100, 100)}%`
                            }}
                          />
                        </div>
                        <span className="text-sm font-medium text-gray-900">
                          {classroom.student_count}/{classroom.capacity}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => router.push(`/school/academics/classrooms/${classroom.id}`)}
                          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(classroom)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* Grid Views */
          <div className={getGridClass()}>
            {filteredClassrooms.map((classroom) => (
              <div
                key={classroom.id}
                className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => router.push(`/school/academics/classrooms/${classroom.id}`)}
              >
                {/* Header - Lime Green */}
                <div 
                  className="p-4"
                  style={{ backgroundColor: '#D0E76A' }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div 
                        className="p-2 rounded-lg flex-shrink-0"
                        style={{ backgroundColor: '#bcd654' }}
                      >
                        <Users className="w-5 h-5 text-gray-800" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-gray-900 truncate">{classroom.name}</h3>
                        <p className="text-sm text-gray-700">{classroom.code}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-700 pt-2 border-t border-gray-700/10">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span className="truncate">{classroom.curriculum_name} • {classroom.level_name}</span>
                  </div>
                </div>

                {/* Body */}
                <div className="p-4 space-y-3">
                  {/* Teacher */}
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Teacher:</span>
                    <span className="font-medium text-gray-900 truncate ml-2">
                      {classroom.teacher_name || <span className="text-gray-400">Not assigned</span>}
                    </span>
                  </div>

                  {/* Students */}
                  <div>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-600">Students:</span>
                      <span className="font-medium text-gray-900">
                        {classroom.student_count}/{classroom.capacity}
                      </span>
                    </div>
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-school-primary-purple h-2 rounded-full transition-all"
                        style={{
                          width: `${Math.min((classroom.student_count / classroom.capacity) * 100, 100)}%`
                        }}
                      />
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-2 border-t border-gray-200">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/school/academics/classrooms/${classroom.id}`);
                      }}
                      className="flex-1 px-3 py-2 text-sm text-school-primary-purple border border-school-primary-purple/20 rounded-lg hover:bg-school-primary-purple/5 transition-colors"
                    >
                      <Eye className="w-4 h-4 inline mr-1" />
                      View
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteClick(classroom);
                      }}
                      className="px-3 py-2 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              Delete Classroom?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{classroomToDelete?.name}</strong>? 
              This action cannot be undone and may affect students assigned to this classroom.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button 
              onClick={handleDeleteConfirm} 
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Classroom
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}