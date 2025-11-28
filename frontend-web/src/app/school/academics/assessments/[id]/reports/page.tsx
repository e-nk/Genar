'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ChartNoAxesColumnDecreasing,
  Users,
  MousePointerClick,
  School,
  Tag,
  Check,
  AlertTriangle,
  LockKeyhole,
  Unlock,
  ArrowDownWideNarrow,
  ChartNoAxesColumn,
  TrendingUpDown,
  ClipboardList,
  ChevronsUpDown,
  BookOpen,
  GitCompareArrows,
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/contexts/ThemeContext';
import A4Container from '@/components/A4Container';

interface Assessment {
  id: number;
  name: string;
  academic_year_name: string;
  term_name: string;
  level_name: string;
  assessment_type_name: string;
  is_combined: boolean;
  show_ranking: boolean;
  status: string;
  is_closed: boolean;
}

export default function AssessmentReportsPage() {
  const router = useRouter();
  const params = useParams();
  const { branding } = useTheme();

  const assessmentId = params.id as string;

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssessment();
  }, [assessmentId]);

  const fetchAssessment = async () => {
    try {
      setLoading(true);
      const response = await api.get<Assessment>(
        `/api/school/academics/assessments/${assessmentId}/`
      );
      setAssessment(response);
    } catch (error: any) {
      console.error('Error fetching assessment:', error);
      toast.error(error.message || 'Failed to fetch assessment');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'complete':
        return 'bg-green-100 text-green-700';
      case 'incomplete':
        return 'bg-yellow-100 text-yellow-700';
      case 'not_started':
        return 'bg-gray-100 text-gray-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-navy"></div>
        </div>
      </A4Container>
    );
  }

  if (!assessment) {
    return (
      <A4Container>
        <div className="text-center py-12 text-gray-500">
          <p>Failed to load assessment</p>
        </div>
      </A4Container>
    );
  }

  return (
    <A4Container>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ChartNoAxesColumnDecreasing className="w-6 h-6 text-gray-700" />
            <h1 className="text-2xl font-bold text-gray-900">Assessment Reports and Analysis</h1>
          </div>
        </div>

        {/* Assessment Info and Status Pills */}
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="text-lg font-semibold text-gray-900">
            {assessment.academic_year_name} {assessment.level_name} {assessment.term_name} {assessment.is_combined ? 'Combined' : assessment.assessment_type_name}
          </h2>
          {assessment.is_combined && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
              <Tag className="w-3.5 h-3.5" />
              Combined
            </span>
          )}
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium capitalize ${getStatusBadgeColor(assessment.status)}`}>
            {assessment.status === 'complete' ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5" />
            )}
            {assessment.status}
          </span>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
            assessment.is_closed ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
          }`}>
            {assessment.is_closed ? (
              <>
                <LockKeyhole className="w-3.5 h-3.5" />
                Closed
              </>
            ) : (
              <>
                <Unlock className="w-3.5 h-3.5" />
                Open
              </>
            )}
          </span>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
            assessment.show_ranking ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}>
            <ArrowDownWideNarrow className="w-3.5 h-3.5" />
            {assessment.show_ranking ? 'Ranked' : 'Not Ranked'}
          </span>
        </div>

        {/* Report Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Student Results Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full">
            <div className="p-6 flex flex-col flex-1">
              <div className="flex items-center gap-3 mb-3">
                <Users className="w-6 h-6 text-school-primary-navy" />
                <h3 className="text-lg font-semibold text-gray-900">
                  Students Results
                </h3>
              </div>
              <p className="text-sm text-gray-600 mb-6 flex-1">
                Results report for all students enrolled in this assessment
              </p>
              <Button
                onClick={() => router.push(`/school/academics/assessments/${assessmentId}/reports/students`)}
                className="w-full flex items-center justify-center gap-2"
                style={{ backgroundColor: branding.primary_color }}
              >
                <MousePointerClick className="w-4 h-4" />
                View Details
              </Button>
            </div>
          </div>

          {/* Classroom Results Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full">
            <div className="p-6 flex flex-col flex-1">
              <div className="flex items-center gap-3 mb-3">
                <School className="w-6 h-6 text-school-primary-navy" />
                <h3 className="text-lg font-semibold text-gray-900">
                  Classroom Results
                </h3>
              </div>
              <p className="text-sm text-gray-600 mb-6 flex-1">
                Results by classroom
              </p>
              <Button
                onClick={() => router.push(`/school/academics/assessments/${assessmentId}/classrooms`)}
                className="w-full flex items-center justify-center gap-2"
                style={{ backgroundColor: branding.primary_color }}
              >
                <MousePointerClick className="w-4 h-4" />
                View Details
              </Button>
            </div>
          </div>

          {/* Grade Distribution Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full">
            <div className="p-6 flex flex-col flex-1">
              <div className="flex items-center gap-3 mb-3">
                <ChartNoAxesColumn className="w-6 h-6 text-school-primary-navy" />
                <h3 className="text-lg font-semibold text-gray-900">
                  Grade Distribution
                </h3>
              </div>
              <p className="text-sm text-gray-600 mb-6 flex-1">
                By subject, student, classroom
              </p>
              <Button
                onClick={() => router.push(`/school/academics/assessments/${assessmentId}/reports/grade-distribution`)}
                className="w-full flex items-center justify-center gap-2"
                style={{ backgroundColor: branding.primary_color }}
              >
                <MousePointerClick className="w-4 h-4" />
                View Details
              </Button>
            </div>
          </div>

          {/* Subject Ranking Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full">
            <div className="p-6 flex flex-col flex-1">
              <div className="flex items-center gap-3 mb-3">
                <ArrowDownWideNarrow className="w-6 h-6 text-school-primary-navy" />
                <h3 className="text-lg font-semibold text-gray-900">
                  Subject Ranking
                </h3>
              </div>
              <p className="text-sm text-gray-600 mb-6 flex-1">
                Subject performance by score
              </p>
              <Button
                onClick={() => router.push(`/school/academics/assessments/${assessmentId}/reports/subject-ranking`)}
                className="w-full flex items-center justify-center gap-2"
                style={{ backgroundColor: branding.primary_color }}
              >
                <MousePointerClick className="w-4 h-4" />
                View Details
              </Button>
            </div>
          </div>

          {/* Subject Analysis Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full">
            <div className="p-6 flex flex-col flex-1">
              <div className="flex items-center gap-3 mb-3">
                <TrendingUpDown className="w-6 h-6 text-school-primary-navy" />
                <h3 className="text-lg font-semibold text-gray-900">
                  Subject Analysis
                </h3>
              </div>
              <p className="text-sm text-gray-600 mb-6 flex-1">
                Breakdown of subject performance
              </p>
              <Button
                onClick={() => router.push(`/school/academics/assessments/${assessmentId}/reports/subject-analysis`)}
                className="w-full flex items-center justify-center gap-2"
                style={{ backgroundColor: branding.primary_color }}
              >
                <MousePointerClick className="w-4 h-4" />
                View Details
              </Button>
            </div>
          </div>

          {/* Mark Sheets Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full">
            <div className="p-6 flex flex-col flex-1">
              <div className="flex items-center gap-3 mb-3">
                <ClipboardList className="w-6 h-6 text-school-primary-navy" />
                <h3 className="text-lg font-semibold text-gray-900">
                  Mark Sheets
                </h3>
              </div>
              <p className="text-sm text-gray-600 mb-6 flex-1">
                All submitted results by paper
              </p>
              <Button
                onClick={() => router.push(`/school/academics/assessments/${assessmentId}/reports/mark-sheets`)}
                className="w-full flex items-center justify-center gap-2"
                style={{ backgroundColor: branding.primary_color }}
              >
                <MousePointerClick className="w-4 h-4" />
                View Details
              </Button>
            </div>
          </div>

          {/* Top & Bottom Performers Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full">
            <div className="p-6 flex flex-col flex-1">
              <div className="flex items-center gap-3 mb-3">
                <ChevronsUpDown className="w-6 h-6 text-school-primary-navy" />
                <h3 className="text-lg font-semibold text-gray-900">
                  Top & Bottom Performers
                </h3>
              </div>
              <p className="text-sm text-gray-600 mb-6 flex-1">
                Leading and Trailing Performers
              </p>
              <Button
                onClick={() => router.push(`/school/academics/assessments/${assessmentId}/reports/top-bottom`)}
                className="w-full flex items-center justify-center gap-2"
                style={{ backgroundColor: branding.primary_color }}
              >
                <MousePointerClick className="w-4 h-4" />
                View Details
              </Button>
            </div>
          </div>

          {/* Subject Top & Bottom Performers Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full">
            <div className="p-6 flex flex-col flex-1">
              <div className="flex items-center gap-3 mb-3">
                <BookOpen className="w-6 h-6 text-school-primary-navy" />
                <h3 className="text-lg font-semibold text-gray-900">
                  Subject Top & Bottom
                </h3>
              </div>
              <p className="text-sm text-gray-600 mb-6 flex-1">
                Top and bottom performers per subject
              </p>
              <Button
                onClick={() => router.push(`/school/academics/assessments/${assessmentId}/reports/subject-top-bottom`)}
                className="w-full flex items-center justify-center gap-2"
                style={{ backgroundColor: branding.primary_color }}
              >
                <MousePointerClick className="w-4 h-4" />
                View Details
              </Button>
            </div>
          </div>

          {/* Deviation Ranking Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full">
            <div className="p-6 flex flex-col flex-1">
              <div className="flex items-center gap-3 mb-3">
                <GitCompareArrows className="w-6 h-6 text-school-primary-navy" />
                <h3 className="text-lg font-semibold text-gray-900">
                  Deviation Ranking
                </h3>
              </div>
              <p className="text-sm text-gray-600 mb-6 flex-1">
                Student deviation from class mean
              </p>
              <Button
                onClick={() => router.push(`/school/academics/assessments/${assessmentId}/reports/deviation-ranking`)}
                className="w-full flex items-center justify-center gap-2"
                style={{ backgroundColor: branding.primary_color }}
              >
                <MousePointerClick className="w-4 h-4" />
                View Details
              </Button>
            </div>
          </div>
        </div>
      </div>
    </A4Container>
  );
}
