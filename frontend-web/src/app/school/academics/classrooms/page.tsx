'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Users, BookOpen, User, Eye, Trash2, Code } from 'lucide-react';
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
					const data = await api.get<{ classes: Classroom[] }>('/api/school/academics/classrooms');
					setClassrooms(data.classes); 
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
    // Main container with standard padding, no max-width (full-width) py-8 px-6
    <div className="space-y-8 ">
      
      {/* Header - Styled with Brand Colors */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-school-primary-blue mb-1">Classrooms</h1>
          <p className="text-school-primary-blue/70">
            Manage your school's classrooms and class groups
          </p>
        </div>
        <Button
          onClick={() => router.push('/school/academics/classrooms/create')}
          className="bg-school-primary-violet hover:bg-school-primary-blue transition-colors"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Classroom
        </Button>
      </div>

      {/* Empty State - Styled with Brand Tints */}
      {classrooms.length === 0 ? (
        <div className="bg-white rounded-xl border border-school-primary-brandtint200 p-8 text-center">
          <div className="w-14 h-14 bg-school-primary-brandtint50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-7 h-7 text-school-primary-violet" />
          </div>
          <h3 className="text-xl font-bold text-school-primary-black mb-2">No Classrooms Yet</h3>
          <p className="text-school-primary-blue/70 mb-5 max-w-md mx-auto">
            Get started by creating your first classroom. You can assign teachers and add students to each classroom.
          </p>
          <Button
            onClick={() => router.push('/school/academics/classrooms/create')}
            className="bg-school-primary-violet hover:bg-school-primary-blue transition-colors"
          >
            <Plus className="w-5 h-5 mr-2" />
            Create Your First Classroom
          </Button>
        </div>
      ) : (
        /* Classrooms Grid - High Density Card Layout */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {classrooms.map((classroom) => (
            <div
              key={classroom.id}
              className="bg-white rounded-lg border border-gray-100 hover:shadow-lg transition-shadow overflow-hidden"
            >
              {/* Header - Green Accent */}
              <div className="p-4 bg-school-primary-green/90 border-b border-school-primary-green/50">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/50 rounded-md">
                      <Users className="w-5 h-5 text-school-primary-violet" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-school-primary-black">{classroom.name}</h3>
                      <p className="text-xs text-school-primary-blue/90">{classroom.code}</p>
                    </div>
                  </div>
                </div>
                {/* Curriculum and Level moved to the header for density */}
                <p className="text-xs mt-3 pt-2 text-school-primary-black/80 border-t border-school-primary-green/50">
                  Curriculum: <span className="font-semibold">{classroom.curriculum_name}</span> | Level: <span className="font-semibold">{classroom.level_name}</span>
                </p>
              </div>

              {/* Info & Stats - Compacted */}
              <div className="p-4 space-y-2 text-sm">
                
                {/* Teacher Info */}
                {classroom.teacher_name && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Class Teacher:</span>
                    <span className="font-medium text-school-primary-black">{classroom.teacher_name}</span>
                  </div>
                )}
                
                {/* Stats */}
                <div className="flex items-center gap-4 pt-3 mt-3 border-t border-gray-100">
                  <div className="flex items-center gap-1 text-sm">
                    <Users className="w-4 h-4 text-school-primary-violet/70" />
                    <span className="text-gray-600 font-medium">{classroom.student_count} Students</span>
                  </div>
                  <div className="flex items-center gap-1 text-sm">
                    <Code className="w-4 h-4 text-school-primary-violet/70" />
                    <span className="text-gray-600 font-medium">{classroom.capacity} Capacity</span>
                  </div>
                </div>

                {/* Progress Bar (Violet) */}
                <div className="pt-2">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-school-primary-violet h-2 rounded-full transition-all"
                      style={{
                        width: `${Math.min((classroom.student_count / classroom.capacity) * 100, 100)}%`
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Actions - Primary Button Style */}
              <div className="p-3 border-t border-gray-100 flex gap-2">
                <Button
                  onClick={() => router.push(`/school/academics/classrooms/${classroom.id}`)}
                  className="flex-1 bg-school-primary-violet hover:bg-school-primary-blue text-school-primary-white transition-colors"
                  size="sm"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  View Details
                </Button>
                <Button
                  onClick={() => handleDelete(classroom)}
                  variant="outline"
                  size="sm"
                  className="text-red-600 hover:text-red-700 hover:bg-red-50 border-gray-200"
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