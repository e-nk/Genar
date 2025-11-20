'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ClipboardList,
  Check,
  AlertTriangle,
  Clock,
  ArrowRight,
  RefreshCw,
  School,
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';

interface Assessment {
  id: number;
  academic_year_name: string;
  term_name: string;
  level_name: string;
  assessment_type_name: string;
  is_combined: boolean;
  status: string;
}

interface SubjectClassroomCombo {
  paper_id: number;
  paper_code: string;
  paper_name: string;
  subject_id: number;
  subject_name: string;
  classroom_id: number;
  classroom_name: string;
  classroom_full_name: string;
  total_students: number;
  submitted_count: number;
  pending_count: number;
  status: string;
  max_marks: number;
}

export default function ResultsOverviewPage() {
  const router = useRouter();
  const params = useParams();
  const assessmentId = params.id as string;

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [combos, setCombos] = useState<SubjectClassroomCombo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssessment();
    fetchResultsOverview();
  }, [assessmentId]);

  const fetchAssessment = async () => {
    try {
      const data: any = await api.get(`/api/school/academics/assessments/${assessmentId}/`);
      setAssessment(data);
    } catch (error: any) {
      console.error('Error fetching assessment:', error);
      toast.error(error.message || 'Failed to fetch assessment');
    }
  };

  const fetchResultsOverview = async () => {
    try {
      setLoading(true);
      const data: any = await api.get(`/api/school/academics/assessments/${assessmentId}/results/`);
      setCombos(data.results || []);
    } catch (error: any) {
      console.error('Error fetching results overview:', error);
      toast.error(error.message || 'Failed to fetch results overview');
      setCombos([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    fetchResultsOverview();
    toast.success('Refreshed results overview');
  };

  const handleSubmitResults = (paperId: number, classroomId: number) => {
    router.push(`/school/academics/assessments/${assessmentId}/results/${paperId}?classroom=${classroomId}`);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'complete':
        return <Check className="w-3 h-3" />;
      case 'partial':
        return <AlertTriangle className="w-3 h-3" />;
      case 'pending':
        return <Clock className="w-3 h-3" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'complete':
        return 'bg-green-100 text-green-700 border border-green-200';
      case 'partial':
        return 'bg-yellow-100 text-yellow-700 border border-yellow-200';
      case 'pending':
        return 'bg-gray-100 text-gray-700 border border-gray-200';
      default:
        return 'bg-gray-100 text-gray-700 border border-gray-200';
    }
  };

  if (!assessment) {
    return (
      <A4Container>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-navy"></div>
        </div>
      </A4Container>
    );
  }

  return (
    <A4Container>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-school-primary-navy" />
          <h1 className="text-xl font-semibold text-school-primary-navy">Results Submission</h1>
        </div>
        <button
          onClick={handleRefresh}
          className="flex items-center gap-2 px-3 py-1.5 text-sm bg-white border border-gray-300 rounded hover:bg-gray-50"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Assessment Info */}
      <div className="mb-4 p-3 bg-white border border-gray-200 rounded">
        <div className="flex items-center gap-2">
          <h2 className="font-medium text-school-primary-navy">
            {assessment.academic_year_name} {assessment.term_name} - {assessment.level_name} {assessment.assessment_type_name}
          </h2>
        </div>
      </div>

      {/* Results Table */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-navy"></div>
          </div>
        ) : combos.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <School className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No subject-classroom combinations found</p>
            <p className="text-sm mt-1">Enroll students first to see results submission options</p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-2 px-3 text-xs font-medium text-gray-700">Subject</th>
                <th className="text-left py-2 px-3 text-xs font-medium text-gray-700">Paper</th>
                <th className="text-left py-2 px-3 text-xs font-medium text-gray-700">Classroom</th>
                <th className="text-center py-2 px-3 text-xs font-medium text-gray-700">Students</th>
                <th className="text-center py-2 px-3 text-xs font-medium text-gray-700">Submitted</th>
                <th className="text-center py-2 px-3 text-xs font-medium text-gray-700">Status</th>
                <th className="text-center py-2 px-3 text-xs font-medium text-gray-700">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {combos.map((combo, index) => (
                <tr key={`${combo.paper_id}-${combo.classroom_id}-${index}`} className="hover:bg-gray-50">
                  <td className="py-2 px-3 text-xs">
                    <div className="font-medium text-school-primary-navy">{combo.subject_name}</div>
                  </td>
                  <td className="py-2 px-3 text-xs">
                    <div className="font-medium">{combo.paper_code}</div>
                    <div className="text-gray-500 text-xs">Max: {combo.max_marks}</div>
                  </td>
                  <td className="py-2 px-3 text-xs">
                    <div className="font-medium">{combo.classroom_full_name}</div>
                  </td>
                  <td className="py-2 px-3 text-xs text-center">
                    <span className="font-medium">{combo.total_students}</span>
                  </td>
                  <td className="py-2 px-3 text-xs text-center">
                    <span className="font-medium">{combo.submitted_count}/{combo.total_students}</span>
                  </td>
                  <td className="py-2 px-3 text-xs text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs ${getStatusColor(combo.status)}`}>
                      {getStatusIcon(combo.status)}
                      {combo.status}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-xs text-center">
                    <button
                      onClick={() => handleSubmitResults(combo.paper_id, combo.classroom_id)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs text-school-primary-navy hover:bg-school-primary-navy/10 rounded"
                    >
                      {combo.status === 'complete' ? 'Edit' : 'Submit'}
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </A4Container>
  );
}
