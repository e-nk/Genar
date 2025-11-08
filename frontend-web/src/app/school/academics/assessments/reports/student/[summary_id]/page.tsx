'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Download, Award, TrendingUp, Calendar, User } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface StudentReport {
  student: {
    id: number;
    admission_number: string;
    full_name: string;
  };
  exam: {
    id: number;
    name: string;
    classroom: string;
    term: string;
    start_date: string;
    end_date: string;
  };
  summary: {
    total_marks_obtained: number;
    total_max_marks: number;
    average_percentage: number;
    average_grade: string;
    average_points: number;
    class_rank: number;
    total_students: number;
    class_teacher_comment: string;
    principal_comment: string;
  };
  subject_results: Array<{
    subject_name: string;
    subject_code: string;
    max_marks: number;
    marks_obtained: number;
    grade: string;
    grade_points: number;
    remarks: string;
    is_absent: boolean;
  }>;
}

export default function StudentReportCardPage() {
  const router = useRouter();
  const params = useParams();
  const summaryId = params.summary_id as string;

  const [report, setReport] = useState<StudentReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReport();
  }, [summaryId]);

  const fetchReport = async () => {
    try {
      const data = await api.get<StudentReport>(`/api/school/assessments/summaries/${summaryId}/report`);
      setReport(data);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load report card');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading report card...</p>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Report card not found</p>
        <Button onClick={() => router.back()} className="mt-4">
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Action Bar - Hidden on Print */}
      <div className="flex items-center justify-between print:hidden">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="hover:bg-gray-100"
          size="sm"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Reports
        </Button>
        <Button
          onClick={handlePrint}
          size="sm"
          className="bg-school-primary-purple hover:bg-school-primary-purple/90"
        >
          <Download className="w-4 h-4 mr-2" />
          Print Report
        </Button>
      </div>

      {/* Report Card Container */}
      <div className="bg-white rounded-lg border border-gray-200 p-8 print:border-0 print:p-0">
        {/* Header */}
        <div 
          className="rounded-lg p-6 mb-6 print:rounded-none"
          style={{ backgroundColor: '#D0E76A', borderColor: '#bcd654' }}
        >
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">STUDENT REPORT CARD</h1>
            <p className="text-lg text-gray-800 mt-2">{report.exam.name}</p>
            <p className="text-sm text-gray-700 mt-1">{report.exam.classroom} • {report.exam.term}</p>
            <p className="text-xs text-gray-600 mt-1">
              {new Date(report.exam.start_date).toLocaleDateString()} - {new Date(report.exam.end_date).toLocaleDateString()}
            </p>
          </div>
        </div>

        {/* Student Info */}
        <div className="grid grid-cols-2 gap-4 mb-6 pb-6 border-b border-gray-200">
          <div>
            <p className="text-xs text-gray-600 mb-1">Student Name</p>
            <p className="text-base font-semibold text-gray-900">{report.student.full_name}</p>
          </div>
          <div>
            <p className="text-xs text-gray-600 mb-1">Admission Number</p>
            <p className="text-base font-semibold text-gray-900">{report.student.admission_number}</p>
          </div>
        </div>

        {/* Performance Summary */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-100">
            <Award className="w-6 h-6 text-blue-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-blue-900">{report.summary.class_rank}</p>
            <p className="text-xs text-blue-700">Class Rank</p>
            <p className="text-xs text-gray-600 mt-1">of {report.summary.total_students}</p>
          </div>

          <div className="text-center p-4 bg-green-50 rounded-lg border border-green-100">
						<TrendingUp className="w-6 h-6 text-green-600 mx-auto mb-2" />
						<p className="text-2xl font-bold text-green-900">{Number(report.summary.average_percentage).toFixed(1)}%</p>
						<p className="text-xs text-green-700">Average</p>
					</div>

					<div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-100">
						<Award className="w-6 h-6 text-purple-600 mx-auto mb-2" />
						<p className="text-2xl font-bold text-purple-900">{report.summary.average_grade}</p>
						<p className="text-xs text-purple-700">Grade</p>
					</div>

					<div className="text-center p-4 bg-yellow-50 rounded-lg border border-yellow-100">
						<TrendingUp className="w-6 h-6 text-yellow-600 mx-auto mb-2" />
						<p className="text-2xl font-bold text-yellow-900">{Number(report.summary.average_points).toFixed(1)}</p>
						<p className="text-xs text-yellow-700">Points</p>
					</div>
        </div>

        {/* Subject Results Table */}
        <div className="mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Subject Performance</h2>
          <table className="w-full">
            <thead style={{ backgroundColor: '#D0E76A' }}>
              <tr>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-900">Subject</th>
                <th className="text-center px-4 py-3 text-sm font-semibold text-gray-900">Marks</th>
                <th className="text-center px-4 py-3 text-sm font-semibold text-gray-900">Grade</th>
                <th className="text-center px-4 py-3 text-sm font-semibold text-gray-900">Points</th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-900">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {report.subject_results.map((result, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{result.subject_name}</p>
                    <p className="text-xs text-gray-600">{result.subject_code}</p>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {result.is_absent ? (
                      <span className="text-red-600 font-medium">Absent</span>
                    ) : (
                      <span className="font-semibold text-gray-900">
                        {result.marks_obtained} / {result.max_marks}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="font-bold text-gray-900">{result.grade || '-'}</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="font-medium text-gray-900">{result.grade_points?.toFixed(1) || '-'}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-sm text-gray-700">{result.remarks || '-'}</span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot style={{ backgroundColor: '#f3f4f6' }}>
							<tr className="font-bold">
								<td className="px-4 py-3 text-gray-900">TOTAL</td>
								<td className="px-4 py-3 text-center text-gray-900">
									{Number(report.summary.total_marks_obtained).toFixed(1)} / {report.summary.total_max_marks}
								</td>
								<td className="px-4 py-3 text-center text-gray-900">{report.summary.average_grade}</td>
								<td className="px-4 py-3 text-center text-gray-900">{Number(report.summary.average_points).toFixed(1)}</td>
								<td className="px-4 py-3"></td>
							</tr>
						</tfoot>
          </table>
        </div>

        {/* Comments */}
        {(report.summary.class_teacher_comment || report.summary.principal_comment) && (
          <div className="space-y-4">
            {report.summary.class_teacher_comment && (
              <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
                <p className="text-sm font-semibold text-blue-900 mb-2">Class Teacher's Comment</p>
                <p className="text-sm text-gray-800">{report.summary.class_teacher_comment}</p>
              </div>
            )}

            {report.summary.principal_comment && (
              <div className="bg-purple-50 border border-purple-100 rounded-lg p-4">
                <p className="text-sm font-semibold text-purple-900 mb-2">Principal's Comment</p>
                <p className="text-sm text-gray-800">{report.summary.principal_comment}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}