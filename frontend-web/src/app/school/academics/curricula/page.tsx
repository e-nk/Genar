'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, BookOpen, Calendar, Users, Eye, Edit, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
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

export default function CurriculaPage() {
  const router = useRouter();
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCurricula();
  }, []);

  const fetchCurricula = async () => {
    try {
      const data = await api.get<{ curricula: Curriculum[] }>('/api/school/academics/curricula/');
      setCurricula(data.curricula);
    } catch (error) {
      toast.error('Failed to load curricula');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (curriculum: Curriculum) => {
    if (!confirm(`Are you sure you want to delete ${curriculum.name}?`)) return;

    try {
      await api.delete(`/api/school/academics/curricula/${curriculum.id}`);
      toast.success('Curriculum deleted successfully');
      fetchCurricula();
    } catch (error) {
      toast.error('Failed to delete curriculum');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading curricula...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Curricula</h1>
          <p className="text-gray-600">
            Manage your school's academic curricula and programs
          </p>
        </div>
        <Button
          onClick={() => router.push('/school/academics/curricula/create')}
          className="bg-school-primary-blue hover:bg-school-primary-violet"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Curriculum
        </Button>
      </div>

      {/* Empty State */}
      {curricula.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">No Curricula Yet</h3>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            Get started by creating your first curriculum. You can add subjects, grades, and assessment types to each curriculum.
          </p>
          <Button
            onClick={() => router.push('/school/academics/curricula/create')}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            <Plus className="w-5 h-5 mr-2" />
            Create Your First Curriculum
          </Button>
        </div>
      ) : (
        /* Curricula Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {curricula.map((curriculum) => (
            <div
              key={curriculum.id}
              className="bg-white rounded-xl border border-gray-200 hover:shadow-lg transition-shadow overflow-hidden"
            >
              {/* Header */}
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-100 rounded-lg">
                      <BookOpen className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">{curriculum.name}</h3>
                      <p className="text-sm text-gray-500">{curriculum.code}</p>
                    </div>
                  </div>
                </div>
                <p className="text-sm text-gray-600">{curriculum.branch_name}</p>
              </div>

              {/* Info */}
              <div className="p-6 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Session Type</span>
                  <span className="font-medium text-gray-900 capitalize">
                    {curriculum.session_name}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Level Type</span>
                  <span className="font-medium text-gray-900 capitalize">
                    {curriculum.level_name}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Level Range</span>
                  <span className="font-medium text-gray-900">
                    {curriculum.level_starts_from} - {curriculum.level_ends_at}
                  </span>
                </div>

                {/* Stats */}
                <div className="flex items-center gap-4 pt-3 border-t border-gray-200">
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600">{curriculum.levels_count} Levels</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <BookOpen className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600">{curriculum.subjects_count} Subjects</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="p-4 bg-gray-50 border-t border-gray-200 flex gap-2">
                <Button
                  onClick={() => router.push(`/school/academics/curricula/${curriculum.id}`)}
                  variant="outline"
                  size="sm"
                  className="flex-1"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  View
                </Button>
                <Button
                  onClick={() => handleDelete(curriculum)}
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