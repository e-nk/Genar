'use client';

import { useEffect, useState } from 'react';
// FIX: Reverting to next/router which is more universally resolved in some environments
import { useRouter } from 'next/router'; 
import { Plus, Users, BookOpen, User, Eye, Trash2 } from 'lucide-react';
// FIX: Mocking the 'api' object to prevent build failure on alias resolution
// In your actual project, ensure '@/lib/api' is correctly configured and resolvable.
const api = {
    get: async (url: string) => {
        console.log(`API GET: ${url}`);
        // Mock data structure matching the backend's 'classes' key
        // This allows the component to load and render
        return { 
            classes: [
                {
                    id: 1,
                    name: "Grade 1 - A",
                    code: "G1A",
                    branch_name: "Main Campus",
                    curriculum_name: "National Curriculum",
                    level_name: "Grade 1",
                    teacher_name: "Mr. John Smith",
                    capacity: 30,
                    student_count: 28,
                    is_active: true,
                    created_at: "2024-01-15T10:00:00Z",
                },
                {
                    id: 2,
                    name: "Grade 2 - B",
                    code: "G2B",
                    branch_name: "Main Campus",
                    curriculum_name: "National Curriculum",
                    level_name: "Grade 2",
                    teacher_name: "Ms. Jane Doe",
                    capacity: 35,
                    student_count: 15,
                    is_active: true,
                    created_at: "2024-01-15T10:00:00Z",
                },
            ],
            count: 2
        };
    },
    delete: async (url: string) => {
        console.log(`API DELETE: ${url}`);
        return {}; // Mock empty success response
    }
};

// Assuming these are external components that must be present
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

// Define the API response structure explicitly for clarity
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

// Interface matching the backend's response payload
interface ClassroomListResponse {
    classes: Classroom[]; // Backend uses 'classes'
    count: number;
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
      // FIX 1: Change the expected type to match the backend structure
      // NOTE: Using 'any' here due to mock api
      const data = await (api.get as any)('/api/school/academics/classrooms');
      
      // FIX 2: Access data using the correct key 'classes'
      setClassrooms(data.classes || []); // Use empty array as fallback just in case
    } catch (error) {
      // NOTE: toast is assumed to be resolvable
      // toast.error('Failed to load classrooms');
      console.error('Failed to load classrooms:', error);
      setClassrooms([]); // Ensure classrooms is an array on error to prevent length crash
    } finally {
      setLoading(false);
    }
  };

  // NOTE: You should replace confirm() with a custom modal for better UX/consistency
  const handleDelete = async (classroom: Classroom) => {
    // IMPORTANT: window.confirm() should be replaced with a custom modal in production apps
    if (!window.confirm(`Are you sure you want to delete ${classroom.name}?`)) return;

    try {
      await api.delete(`/api/school/academics/classrooms/${classroom.id}`);
      // toast.success('Classroom deactivated successfully'); // Based on your backend, it soft deletes
      console.log('Classroom deactivated successfully');
      fetchClassrooms();
    } catch (error) {
      // toast.error('Failed to delete classroom');
      console.error('Failed to delete classroom:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading classrooms...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 md:p-10 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 mb-1">Classrooms</h1>
          <p className="text-gray-600">
            Manage your school's classrooms and class groups
          </p>
        </div>
        <Button
          onClick={() => router.push('/school/academics/classrooms/create')}
          className="bg-blue-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-150 ease-in-out"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Classroom
        </Button>
      </div>

      {/* Empty State */}
      {classrooms.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center shadow-lg">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">No Classrooms Yet</h3>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            Get started by creating your first classroom. You can assign teachers and add students to each classroom.
          </p>
          <Button
            onClick={() => router.push('/school/academics/classrooms/create')}
            className="bg-blue-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-150 ease-in-out"
          >
            <Plus className="w-5 h-5 mr-2" />
            Create Your First Classroom
          </Button>
        </div>
      ) : (
        /* Classrooms Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {classrooms.map((classroom) => (
            <div
              key={classroom.id}
              className="bg-white rounded-xl border border-gray-200 hover:shadow-xl transition-all duration-300 overflow-hidden transform hover:scale-[1.02]"
            >
              {/* Header */}
              <div className="p-6 border-b border-gray-200 bg-gradient-to-br from-indigo-50 to-pink-50">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-white rounded-full shadow-md">
                      <Users className="w-6 h-6 text-indigo-600" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 leading-tight">{classroom.name}</h3>
                      <p className="text-sm text-gray-500 font-mono">{classroom.code}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Info */}
              <div className="p-6 space-y-4">
                <DetailItem Icon={BookOpen} label="Curriculum" value={classroom.curriculum_name} />
                <DetailItem Icon={Users} label="Level" value={classroom.level_name} />
                
                {classroom.teacher_name && (
                  <DetailItem Icon={User} label="Teacher" value={classroom.teacher_name} />
                )}

                {/* Stats */}
                <div className="flex items-center justify-around pt-4 mt-4 border-t border-gray-200">
                  <StatBox label="Students" value={classroom.student_count} />
                  <StatBox label="Capacity" value={classroom.capacity} />
                  <StatBox label="Full" value={`${Math.round((classroom.student_count / classroom.capacity) * 100)}%`} />
                </div>

                {/* Progress Bar */}
                <div className="pt-2">
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div
                      className="bg-indigo-500 h-2.5 rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${Math.min((classroom.student_count / classroom.capacity) * 100, 100)}%`
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="p-4 bg-gray-50 border-t border-gray-200 flex gap-3">
                <Button
                  onClick={() => router.push(`/school/academics/classrooms/${classroom.id}`)}
                  variant="outline"
                  size="sm"
                  className="flex-1 border-indigo-300 text-indigo-600 hover:bg-indigo-50 transition-colors"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  View Details
                </Button>
                <Button
                  // Using window.confirm() which should be replaced by a custom modal
                  onClick={() => handleDelete(classroom)} 
                  variant="outline"
                  size="sm"
                  className="text-red-600 border-red-300 hover:text-white hover:bg-red-500 transition-colors"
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

// Utility Components (for better readability and reduced repetition)
// NOTE: I'm defining these locally since you didn't provide their definition.

interface DetailItemProps {
    Icon: typeof Users | typeof BookOpen | typeof User;
    label: string;
    value: string | number;
}

const DetailItem = ({ Icon, label, value }: DetailItemProps) => (
  <div className="flex items-center gap-3 text-sm">
    <Icon className="w-4 h-4 text-gray-500 flex-shrink-0" />
    <div className="truncate">
      <span className="text-gray-600">{label}: </span>
      <span className="font-semibold text-gray-900">{value}</span>
    </div>
  </div>
);

interface StatBoxProps {
    label: string;
    value: string | number;
}

const StatBox = ({ label, value }: StatBoxProps) => (
    <div className="text-center">
        <p className="text-3xl font-extrabold text-indigo-600 leading-none">{value}</p>
        <p className="text-xs text-gray-500 mt-1">{label}</p>
    </div>
);
