'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Users, BookOpen, User, Edit } from 'lucide-react';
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
}

export default function ClassroomDetailPage() {
  const router = useRouter();
  const params = useParams();
  const classroomId = params.id as string;

  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchClassroom();
  }, [classroomId]);

  const fetchClassroom = async () => {
    try {
      const data = await api.get<Classroom>(`/api/school/academics/classrooms/${classroomId}`);
      setClassroom(data);
    } catch (error) {
      toast.error('Failed to load classroom');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading classroom...</p>
        </div>
      </div>
    );
  }

  if (!classroom) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Classroom not found</p>
        <Button onClick={() => router.back()} className="mt-4">
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Button
          variant="ghost"
          onClick={() => router.push('/school/academics/classrooms')}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Classrooms
        </Button>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{classroom.name}</h1>
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <span>Code: {classroom.code}</span>
              <span>•</span>
              <span>{classroom.curriculum_name}</span>
              <span>•</span>
              <span>{classroom.level_name}</span>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => router.push(`/school/academics/classrooms/${classroomId}/edit`)}
          >
            <Edit className="w-4 h-4 mr-2" />
            Edit
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Students</p>
              <p className="text-2xl font-bold text-gray-900">{classroom.student_count}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-100 rounded-lg">
              <BookOpen className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Capacity</p>
              <p className="text-2xl font-bold text-gray-900">{classroom.capacity}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <User className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Teacher</p>
              <p className="text-base font-bold text-gray-900">
                {classroom.teacher_name || 'Not assigned'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Classroom Details */}
      <div className="bg-white rounded-xl p-8 border border-gray-200">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Classroom Details</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="text-sm text-gray-600 mb-1">Branch</p>
            <p className="text-base font-medium text-gray-900">{classroom.branch_name}</p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Curriculum</p>
            <p className="text-base font-medium text-gray-900">{classroom.curriculum_name}</p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Level</p>
            <p className="text-base font-medium text-gray-900">{classroom.level_name}</p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Class Teacher</p>
            <p className="text-base font-medium text-gray-900">
              {classroom.teacher_name || 'Not assigned'}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Capacity Usage</p>
            <div className="flex items-center gap-3">
              <div className="flex-1 bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all"
                  style={{
                    width: `${Math.min((classroom.student_count / classroom.capacity) * 100, 100)}%`
                  }}
                />
              </div>
              <span className="text-sm font-medium text-gray-900">
                {Math.round((classroom.student_count / classroom.capacity) * 100)}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Students Section */}
      <div className="bg-white rounded-xl p-8 border border-gray-200">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Students</h2>
        
        <div className="text-center py-12 text-gray-500">
          <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p>Student management will be available once the Students module is implemented.</p>
        </div>
      </div>
    </div>
  );
}