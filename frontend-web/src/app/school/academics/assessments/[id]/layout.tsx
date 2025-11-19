'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard,
  FileText,
  Users,
  School,
  ClipboardList,
  BarChart3,
  Menu as MenuIcon,
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';

interface Assessment {
  id: number;
  academic_year_name: string;
  term_name: string;
  level_name: string;
  assessment_type_name: string;
  grading_preset_name: string;
  grading_option: string;
  decimal_points: number;
  start_date: string;
  end_date: string;
  show_ranking: boolean;
  is_combined: boolean;
  category: string;
  status: string;
  is_closed: boolean;
  mean_grade: string;
  created_at: string;
}

export default function AssessmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const params = useParams();
  const pathname = usePathname();
  const assessmentId = params.id as string;

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssessment();
  }, [assessmentId]);

  const fetchAssessment = async () => {
    try {
      const data = await api.get<Assessment>(`/api/school/academics/assessments/${assessmentId}`);
      setAssessment(data);
    } catch (error) {
      toast.error('Failed to load assessment');
    } finally {
      setLoading(false);
    }
  };

  const isActive = (path: string) => {
    // Exact match
    if (pathname === path) return true;
    return false;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading assessment...</p>
        </div>
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Assessment not found</p>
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
      {/* Left Sidebar - Assessment Menu */}
      <div className="w-64 flex-shrink-0">
        <div className="sticky top-6 bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="bg-[#D0E76A] px-4 py-3">
            <h3 className="text-sm font-semibold text-gray-900">Assessment Menu</h3>
          </div>
          <div className="p-3">
            <div className="space-y-1">
              <Link
                href={`/school/academics/assessments/${assessmentId}`}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left rounded-lg transition-colors ${
                  isActive(`/school/academics/assessments/${assessmentId}`)
                    ? 'bg-[#D0E76A] text-gray-900 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span className="text-sm">Assessment Dashboard</span>
              </Link>
              <Link
                href={`/school/academics/assessments/${assessmentId}/papers`}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left rounded-lg transition-colors ${
                  isActive(`/school/academics/assessments/${assessmentId}/papers`)
                    ? 'bg-[#D0E76A] text-gray-900 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span className="text-sm">Subject Papers</span>
              </Link>
              <Link
                href={`/school/academics/assessments/${assessmentId}/student-enrollment`}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left rounded-lg transition-colors ${
                  isActive(`/school/academics/assessments/${assessmentId}/student-enrollment`)
                    ? 'bg-[#D0E76A] text-gray-900 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Users className="w-4 h-4" />
                <span className="text-sm">Student Enrollment</span>
              </Link>
              <Link
                href={`/school/academics/assessments/${assessmentId}/classrooms`}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left rounded-lg transition-colors ${
                  isActive(`/school/academics/assessments/${assessmentId}/classrooms`)
                    ? 'bg-[#D0E76A] text-gray-900 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <School className="w-4 h-4" />
                <span className="text-sm">Classrooms</span>
              </Link>
              <Link
                href={`/school/academics/assessments/${assessmentId}/results-submission`}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left rounded-lg transition-colors ${
                  isActive(`/school/academics/assessments/${assessmentId}/results-submission`)
                    ? 'bg-[#D0E76A] text-gray-900 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <ClipboardList className="w-4 h-4" />
                <span className="text-sm">Results Submission</span>
              </Link>
              <Link
                href={`/school/academics/assessments/${assessmentId}/reports`}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left rounded-lg transition-colors ${
                  isActive(`/school/academics/assessments/${assessmentId}/reports`)
                    ? 'bg-[#D0E76A] text-gray-900 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span className="text-sm">Reports & Analysis</span>
              </Link>
              <button
                onClick={() => router.push('/school/academics/assessments')}
                className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <MenuIcon className="w-4 h-4" />
                <span className="text-sm">All Assessments</span>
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
