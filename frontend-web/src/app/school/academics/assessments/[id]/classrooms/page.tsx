'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  School,
  Check,
  AlertTriangle,
  LockKeyhole,
  Unlock,
  ArrowDownWideNarrow,
  Tag,
  RefreshCw,
  FileText,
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
  is_closed: boolean;
  show_ranking: boolean;
}

interface ClassroomStats {
  id: number;
  name: string;
  full_name: string;
  mean_grade: string;
  mean_score: number;
  average_total: number;
  status: string;
  total_enrolled: number;
  completed: number;
  pending: number;
}

interface OverallStats {
  mean_grade: string;
  mean_score: number;
  average_total: number;
  status: string;
  total_enrolled: number;
  completed: number;
  pending: number;
}

export default function AssessmentClassroomsPage() {
  const router = useRouter();
  const params = useParams();
  const assessmentId = params.id as string;

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [classrooms, setClassrooms] = useState<ClassroomStats[]>([]);
  const [overall, setOverall] = useState<OverallStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssessment();
    fetchClassroomStats();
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

  const fetchClassroomStats = async () => {
    try {
      setLoading(true);
      const data: any = await api.get(`/api/school/academics/assessments/${assessmentId}/classrooms/stats/`);
      setClassrooms(data.classrooms || []);
      setOverall(data.overall || null);
    } catch (error: any) {
      console.error('Error fetching classroom stats:', error);
      toast.error(error.message || 'Failed to fetch classroom statistics');
      setClassrooms([]);
      setOverall(null);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    fetchClassroomStats();
    toast.success('Refreshed classroom statistics');
  };

  const handleViewResults = (classroomId?: number) => {
    // Navigate to results page - will be implemented later
    const url = classroomId
      ? `/school/academics/assessments/${assessmentId}/reports/students?classroom=${classroomId}`
      : `/school/academics/assessments/${assessmentId}/reports/students`;
    router.push(url);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'complete':
        return <Check className="w-3 h-3" />;
      case 'partial':
        return <AlertTriangle className="w-3 h-3" />;
      case 'pending':
        return <AlertTriangle className="w-3 h-3" />;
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
          <School className="w-5 h-5 text-school-primary-navy" />
          <h1 className="text-xl font-semibold text-school-primary-navy">Classrooms</h1>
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
        <div className="flex items-center gap-2 mb-2">
          <h2 className="font-medium text-school-primary-navy">
            {assessment.academic_year_name} {assessment.term_name} - {assessment.level_name} {assessment.assessment_type_name}
          </h2>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs ${
            assessment.is_combined ? 'bg-blue-100 text-blue-700 border border-blue-200' : 'bg-gray-100 text-gray-700 border border-gray-200'
          }`}>
            <Tag className="w-3 h-3" />
            {assessment.is_combined ? 'Combined' : 'Submission'}
          </span>
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs ${
            assessment.status === 'complete' ? 'bg-green-100 text-green-700 border border-green-200' : 'bg-yellow-100 text-yellow-700 border border-yellow-200'
          }`}>
            {assessment.status === 'complete' ? <Check className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
            {assessment.status}
          </span>
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs ${
            assessment.is_closed ? 'bg-red-100 text-red-700 border border-red-200' : 'bg-green-100 text-green-700 border border-green-200'
          }`}>
            {assessment.is_closed ? <LockKeyhole className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
            {assessment.is_closed ? 'Closed' : 'Open'}
          </span>
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs ${
            assessment.show_ranking ? 'bg-purple-100 text-purple-700 border border-purple-200' : 'bg-gray-100 text-gray-700 border border-gray-200'
          }`}>
            <ArrowDownWideNarrow className="w-3 h-3" />
            {assessment.show_ranking ? 'Ranking Shown' : 'No Ranking'}
          </span>
        </div>
      </div>

      {/* Classrooms Table */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-navy"></div>
          </div>
        ) : classrooms.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <School className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No classrooms enrolled in this assessment yet</p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-2 px-3 text-xs font-medium text-gray-700">Name</th>
                <th className="text-center py-2 px-3 text-xs font-medium text-gray-700">Mean Grade</th>
                <th className="text-center py-2 px-3 text-xs font-medium text-gray-700">Mean Score</th>
                <th className="text-center py-2 px-3 text-xs font-medium text-gray-700">Average Total</th>
                <th className="text-center py-2 px-3 text-xs font-medium text-gray-700">Status</th>
                <th className="text-center py-2 px-3 text-xs font-medium text-gray-700">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {classrooms.map((classroom) => (
                <tr key={classroom.id} className="hover:bg-gray-50">
                  <td className="py-2 px-3 text-xs">
                    <div className="font-medium text-school-primary-navy">{classroom.full_name}</div>
                    <div className="text-gray-500 text-xs">
                      {classroom.total_enrolled} enrolled • {classroom.completed} complete • {classroom.pending} pending
                    </div>
                  </td>
                  <td className="py-2 px-3 text-xs text-center">
                    <span className="font-semibold text-school-primary-navy">{classroom.mean_grade}</span>
                  </td>
                  <td className="py-2 px-3 text-xs text-center">
                    <span className="font-medium">{classroom.mean_score.toFixed(2)}</span>
                  </td>
                  <td className="py-2 px-3 text-xs text-center">
                    <span className="font-medium">{classroom.average_total.toFixed(2)}</span>
                  </td>
                  <td className="py-2 px-3 text-xs text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs ${getStatusColor(classroom.status)}`}>
                      {getStatusIcon(classroom.status)}
                      {classroom.status}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-xs text-center">
                    <button
                      onClick={() => handleViewResults(classroom.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs text-school-primary-navy hover:bg-school-primary-navy/10 rounded"
                    >
                      <FileText className="w-3 h-3" />
                      Results
                    </button>
                  </td>
                </tr>
              ))}

              {/* Overall Row */}
              {overall && (
                <tr className="bg-school-primary-navy/5 font-semibold border-t-2 border-school-primary-navy">
                  <td className="py-2 px-3 text-xs">
                    <div className="font-semibold text-school-primary-navy">Overall</div>
                    <div className="text-gray-600 text-xs">
                      {overall.total_enrolled} enrolled • {overall.completed} complete • {overall.pending} pending
                    </div>
                  </td>
                  <td className="py-2 px-3 text-xs text-center">
                    <span className="font-bold text-school-primary-navy">{overall.mean_grade}</span>
                  </td>
                  <td className="py-2 px-3 text-xs text-center">
                    <span className="font-semibold text-school-primary-navy">{overall.mean_score.toFixed(2)}</span>
                  </td>
                  <td className="py-2 px-3 text-xs text-center">
                    <span className="font-semibold text-school-primary-navy">{overall.average_total.toFixed(2)}</span>
                  </td>
                  <td className="py-2 px-3 text-xs text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold ${getStatusColor(overall.status)}`}>
                      {getStatusIcon(overall.status)}
                      {overall.status}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-xs text-center">
                    <button
                      onClick={() => handleViewResults()}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs text-school-primary-navy hover:bg-school-primary-navy/10 rounded font-semibold"
                    >
                      <FileText className="w-3 h-3" />
                      Results
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </A4Container>
  );
}
