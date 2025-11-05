'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, BookOpen, Users, Eye, Trash2, GraduationCap, Code } from 'lucide-react';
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
      const data = await api.get<{ curricula: Curriculum[] }>('/api/school/academics/curricula');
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
          {/* Using primary violet for spinner */}
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading curricula...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 ">
      {/* Header - Refined colors */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-school-primary-blue mb-1">Curricula</h1>
          <p className="text-school-primary-blue/70">
            Manage your school's academic curricula and programs
          </p>
        </div>
        <Button
          onClick={() => router.push('/school/academics/curricula/create')}
          // Using primary violet for main action button
          className="bg-school-primary-violet hover:bg-school-primary-blue transition-colors"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Curriculum
        </Button>
      </div>

      {/* Empty State - Reduced size and used brand tint */}
      {curricula.length === 0 ? (
        <div className="bg-white rounded-xl border border-school-primary-brandtint200 p-8 text-center">
          {/* Using brand tint for background, violet for icon */}
          <div className="w-14 h-14 bg-school-primary-brandtint50 rounded-full flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-7 h-7 text-school-primary-violet" />
          </div>
          <h3 className="text-xl font-bold text-school-primary-black mb-2">No Curricula Yet</h3>
          <p className="text-school-primary-blue/70 mb-5 max-w-md mx-auto">
            Get started by creating your first curriculum. You can add subjects, grades, and assessment types to each curriculum.
          </p>
          <Button
            onClick={() => router.push('/school/academics/curricula/create')}
            className="bg-school-primary-violet hover:bg-school-primary-blue transition-colors"
          >
            <Plus className="w-5 h-5 mr-2" />
            Create Your First Curriculum
          </Button>
        </div>
      ) : (
        /* Curricula Grid - Green Header Accent Applied */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {curricula.map((curriculum) => (
            <div
              key={curriculum.id}
              className="bg-white rounded-lg border border-gray-100 hover:shadow-lg transition-shadow overflow-hidden" // Removed border-l-4
            >
              {/* Header - Green Background Applied */}
              <div className="p-4 bg-school-primary-green/90 border-b border-school-primary-green/50">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    {/* Icon using Violet on a subtle white background for contrast */}
                    <div className="p-2 bg-white/50 rounded-md">
                      <GraduationCap className="w-5 h-5 text-school-primary-violet" />
                    </div>
                    <div>
                      {/* Title using Black for readability on Green */}
                      <h3 className="text-base font-bold text-school-primary-black">{curriculum.name}</h3>
                      <p className="text-xs text-school-primary-blue/90">{curriculum.code}</p>
                    </div>
                  </div>
                </div>
                {/* Branch name moved below, using strong font weight */}
                <p className="text-xs mt-3 pt-2 text-school-primary-black/80">
                  Branch: <span className="font-semibold">{curriculum.branch_name}</span>
                </p>
              </div>

              {/* Info - Reduced size and cleaner display */}
              <div className="p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Session Type:</span>
                  <span className="font-medium text-school-primary-black capitalize">
                    {curriculum.session_name}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Level Type:</span>
                  <span className="font-medium text-school-primary-black capitalize">
                    {curriculum.level_name}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Level Range:</span>
                  <span className="font-medium text-school-primary-black">
                    {curriculum.level_starts_from} - {curriculum.level_ends_at}
                  </span>
                </div>

                {/* Stats - Compact and using subtle text color */}
                <div className="flex items-center gap-4 pt-3 mt-3 border-t border-gray-100">
                  <div className="flex items-center gap-1 text-sm">
                    <Users className="w-4 h-4 text-school-primary-violet/70" />
                    <span className="text-gray-600 font-medium">{curriculum.levels_count} Levels</span>
                  </div>
                  <div className="flex items-center gap-1 text-sm">
                    <BookOpen className="w-4 h-4 text-school-primary-violet/70" />
                    <span className="text-gray-600 font-medium">{curriculum.subjects_count} Subjects</span>
                  </div>
                </div>
              </div>

              {/* Actions - Simplified and aligned with brand */}
              <div className="p-3 border-t border-gray-100 flex gap-2">
                <Button
                  onClick={() => router.push(`/school/academics/curricula/${curriculum.id}`)}
                  // Primary action button using violet
                  className="flex-1 bg-school-primary-violet hover:bg-school-primary-purple text-school-primary-white transition-colors"
                  size="sm"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  View Details
                </Button>
                <Button
                  onClick={() => handleDelete(curriculum)}
                  variant="outline"
                  size="sm"
                  // Red text for delete, with a subtle hover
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