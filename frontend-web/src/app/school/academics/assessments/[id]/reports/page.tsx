'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ChartNoAxesColumnDecreasing,
  Users,
  MousePointerClick,
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/contexts/ThemeContext';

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

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'closed':
        return 'bg-gray-100 text-gray-800';
      case 'ranked':
        return 'bg-blue-100 text-blue-800';
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatStatus = (status: string) => {
    return status?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || '';
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-navy"></div>
        </div>
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="p-6">
        <div className="text-center py-12 text-gray-500">
          <p>Failed to load assessment</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <ChartNoAxesColumnDecreasing className="w-6 h-6 text-school-primary-navy" />
        <h1 className="text-2xl font-bold text-school-primary-navy">
          Assessment Reports and Analysis
        </h1>
      </div>

      {/* Assessment Info */}
      <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
        <h2 className="text-lg font-semibold text-school-primary-black mb-2">
          {assessment.name}
        </h2>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-gray-600">
            {assessment.academic_year_name} • {assessment.term_name} • {assessment.level_name}
          </span>
          {assessment.status && (
            <span className={`text-xs px-2 py-1 rounded-full font-medium ${getStatusColor(assessment.status)}`}>
              {formatStatus(assessment.status)}
            </span>
          )}
          {assessment.is_combined && (
            <span className="text-xs px-2 py-1 rounded-full font-medium bg-purple-100 text-purple-800">
              Combined
            </span>
          )}
          {assessment.show_ranking && (
            <span className="text-xs px-2 py-1 rounded-full font-medium bg-blue-100 text-blue-800">
              Ranked
            </span>
          )}
        </div>
      </div>

      {/* Report Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Student Results Card */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
          <div className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <Users className="w-6 h-6 text-school-primary-navy" />
              <h3 className="text-lg font-semibold text-school-primary-black">
                Students Results
              </h3>
            </div>
            <p className="text-sm text-gray-600">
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

        {/* Placeholder for future report cards */}
        {/* You can add more cards here following the same pattern */}
      </div>
    </div>
  );
}
