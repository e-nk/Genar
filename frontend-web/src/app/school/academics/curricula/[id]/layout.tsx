'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  Info,
  Bookmark,
  Star,
  SlidersVertical,
  Tag,
  Menu as MenuIcon,
} from 'lucide-react';
import { api } from '@/lib/api';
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
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export default function CurriculumLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const params = useParams();
  const pathname = usePathname();
  const curriculumId = params.id as string;

  const [curriculum, setCurriculum] = useState<Curriculum | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCurriculum();
  }, [curriculumId]);

  const fetchCurriculum = async () => {
    try {
      const data = await api.get<Curriculum>(`/api/school/academics/curricula/${curriculumId}`);
      setCurriculum(data);
    } catch (error) {
      toast.error('Failed to load curriculum');
    } finally {
      setLoading(false);
    }
  };

  const isActive = (path: string) => {
    // Exact match
    if (pathname === path) return true;
    // For grading presets, also match nested routes
    if (path.includes('/grading-presets') && pathname.includes('/grading-presets')) {
      return true;
    }
    return false;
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
          className="mt-4 px-4 py-2 text-school-primary-navy hover:underline"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Sidebar - Curriculum Menu */}
      <div className="w-64 flex-shrink-0">
        <div className="sticky top-6 bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="bg-[#D0E76A] px-4 py-3">
            <h3 className="text-sm font-semibold text-gray-900">Curriculum Menu</h3>
          </div>
          <div className="p-3">
            <div className="space-y-1">
              <Link
                href={`/school/academics/curricula/${curriculumId}`}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left rounded-lg transition-colors ${
                  isActive(`/school/academics/curricula/${curriculumId}`)
                    ? 'bg-[#D0E76A] text-gray-900 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Info className="w-4 h-4" />
                <span className="text-sm">Curriculum Details</span>
              </Link>
              <Link
                href={`/school/academics/curricula/${curriculumId}/subjects`}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left rounded-lg transition-colors ${
                  isActive(`/school/academics/curricula/${curriculumId}/subjects`)
                    ? 'bg-[#D0E76A] text-gray-900 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Bookmark className="w-4 h-4" />
                <span className="text-sm">Subjects</span>
              </Link>
              <Link
                href={`/school/academics/curricula/${curriculumId}/grades`}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left rounded-lg transition-colors ${
                  isActive(`/school/academics/curricula/${curriculumId}/grades`)
                    ? 'bg-[#D0E76A] text-gray-900 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Star className="w-4 h-4" />
                <span className="text-sm">Grades</span>
              </Link>
              <Link
                href={`/school/academics/curricula/${curriculumId}/grading-presets`}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left rounded-lg transition-colors ${
                  isActive(`/school/academics/curricula/${curriculumId}/grading-presets`)
                    ? 'bg-[#D0E76A] text-gray-900 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <SlidersVertical className="w-4 h-4" />
                <span className="text-sm">Grading Presets</span>
              </Link>
              <Link
                href={`/school/academics/curricula/${curriculumId}/assessment-types`}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left rounded-lg transition-colors ${
                  isActive(`/school/academics/curricula/${curriculumId}/assessment-types`)
                    ? 'bg-[#D0E76A] text-gray-900 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Tag className="w-4 h-4" />
                <span className="text-sm">Assessment Types</span>
              </Link>
              <button
                onClick={() => router.push('/school/academics/curricula')}
                className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <MenuIcon className="w-4 h-4" />
                <span className="text-sm">All Curricula</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1">
        {children}
      </div>
    </div>
  );
}
