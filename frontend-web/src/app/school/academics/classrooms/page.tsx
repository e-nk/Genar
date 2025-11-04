'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Users, BookOpen, User, Eye, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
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

export default function ClassroomsPage() {
  const router = useRouter();
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchClassrooms();
  }, []);

	const fetchClassrooms = async () => {
			try {
					// Change the type definition and the property access
					const data = await api.get<{ classes: Classroom[] }>('/api/school/academics/classrooms');
					// 👇 CHANGE THIS LINE:
					setClassrooms(data.classes); // WAS: setClassrooms(data.classrooms);
			} catch (error) {
					toast.error('Failed to load classrooms');
			} finally {
					setLoading(false);
			}
	};

  const handleDelete = async (classroom: Classroom) => {
    if (!confirm(`Are you sure you want to delete ${classroom.name}?`)) return;

    try {
      await api.delete(`/api/school/academics/classrooms/${classroom.id}`);
      toast.success('Classroom deleted successfully');
      fetchClassrooms();
    } catch (error) {
      toast.error('Failed to delete classroom');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading classrooms...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Classrooms</h1>
          <p className="text-gray-600">
            Manage your school's classrooms and class groups
          </p>
        </div>
        <Button
          onClick={() => router.push('/school/academics/classrooms/create')}
          className="bg-school-primary-blue hover:bg-school-primary-violet"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Classroom
        </Button>
      </div>

      {/* Empty State */}
      {classrooms.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">No Classrooms Yet</h3>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            Get started by creating your first classroom. You can assign teachers and add students to each classroom.
          </p>
          <Button
            onClick={() => router.push('/school/academics/classrooms/create')}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            <Plus className="w-5 h-5 mr-2" />
            Create Your First Classroom
          </Button>
        </div>
      ) : (
        /* Classrooms Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {classrooms.map((classroom) => (
            <div
              key={classroom.id}
              className="bg-white rounded-xl border border-gray-200 hover:shadow-lg transition-shadow overflow-hidden"
            >
              {/* Header */}
              <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-purple-50">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-white rounded-lg shadow-sm">
                      <Users className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">{classroom.name}</h3>
                      <p className="text-sm text-gray-500">{classroom.code}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Info */}
              <div className="p-6 space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <BookOpen className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <div>
                    <span className="text-gray-600">Curriculum: </span>
                    <span className="font-medium text-gray-900">{classroom.curriculum_name}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm">
                  <Users className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <div>
                    <span className="text-gray-600">Level: </span>
                    <span className="font-medium text-gray-900">{classroom.level_name}</span>
                  </div>
                </div>

                {classroom.teacher_name && (
                  <div className="flex items-center gap-2 text-sm">
                    <User className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    <div>
                      <span className="text-gray-600">Teacher: </span>
                      <span className="font-medium text-gray-900">{classroom.teacher_name}</span>
                    </div>
                  </div>
                )}

                {/* Stats */}
                <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-gray-900">{classroom.student_count}</p>
                    <p className="text-xs text-gray-500">Students</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-gray-900">{classroom.capacity}</p>
                    <p className="text-xs text-gray-500">Capacity</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-gray-900">
                      {Math.round((classroom.student_count / classroom.capacity) * 100)}%
                    </p>
                    <p className="text-xs text-gray-500">Full</p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="pt-2">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{
                        width: `${Math.min((classroom.student_count / classroom.capacity) * 100, 100)}%`
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="p-4 bg-gray-50 border-t border-gray-200 flex gap-2">
                <Button
                  onClick={() => router.push(`/school/academics/classrooms/${classroom.id}`)}
                  variant="outline"
                  size="sm"
                  className="flex-1"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  View
                </Button>
                <Button
                  onClick={() => handleDelete(classroom)}
                  variant="outline"
                  size="sm"
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}